use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;

use ls_core::{LsError, LsResult};
use serde_json::{json, Value};

pub fn parse_gguf(path: &Path) -> LsResult<Value> {
    let mut file = File::open(path).map_err(|e| LsError::bad_request(format!("无法打开模型文件: {e}")))?;
    let mut magic = [0u8; 4];
    file.read_exact(&mut magic)
        .map_err(|e| LsError::bad_request(format!("读取 GGUF 失败: {e}")))?;
    if &magic != b"GGUF" {
        return Err(LsError::new("LS-2004", 422, "文件不是 GGUF 格式")
            .hint("请导入 .gguf 模型；Safetensors 需先转换为 GGUF"));
    }
    let version = read_u32(&mut file)?;
    let _tensors = read_u64(&mut file)?;
    let kv_count = read_u64(&mut file)?;
    let mut meta = serde_json::Map::new();
    for _ in 0..kv_count.min(4096) {
        let key = read_string(&mut file)?;
        let ty = read_u32(&mut file)?;
        let value = read_value(&mut file, ty)?;
        meta.insert(key, value);
    }

    let arch = meta
        .get("general.architecture")
        .and_then(Value::as_str)
        .unwrap_or("unknown")
        .to_string();
    let name = meta
        .get("general.name")
        .and_then(Value::as_str)
        .map(ToOwned::to_owned)
        .unwrap_or_else(|| {
            path.file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("model")
                .to_string()
        });
    let ctx_key = format!("{arch}.context_length");
    let context_length = meta
        .get(&ctx_key)
        .and_then(Value::as_u64)
        .or_else(|| meta.get("llama.context_length").and_then(Value::as_u64));
    let file_type = meta.get("general.file_type").and_then(Value::as_u64);
    let size_label = meta
        .get("general.size_label")
        .and_then(Value::as_str)
        .map(ToOwned::to_owned);

    Ok(json!({
        "gguf_version": version,
        "name": name,
        "family": arch,
        "context_length": context_length,
        "quant": quant_name(file_type),
        "size_label": size_label,
        "metadata_keys": meta.len()
    }))
}

fn quant_name(file_type: Option<u64>) -> Option<String> {
    Some(
        match file_type? {
            0 => "F32",
            1 => "F16",
            2 => "Q4_0",
            3 => "Q4_1",
            7 => "Q8_0",
            8 => "Q5_0",
            9 => "Q5_1",
            10 => "Q2_K",
            11 => "Q3_K_S",
            12 => "Q3_K_M",
            13 => "Q3_K_L",
            14 => "Q4_K_S",
            15 => "Q4_K_M",
            16 => "Q5_K_S",
            17 => "Q5_K_M",
            18 => "Q6_K",
            _ => return None,
        }
        .to_string(),
    )
}

fn read_u32(file: &mut File) -> LsResult<u32> {
    let mut buf = [0u8; 4];
    file.read_exact(&mut buf)
        .map_err(|e| LsError::bad_request(e.to_string()))?;
    Ok(u32::from_le_bytes(buf))
}

fn read_u64(file: &mut File) -> LsResult<u64> {
    let mut buf = [0u8; 8];
    file.read_exact(&mut buf)
        .map_err(|e| LsError::bad_request(e.to_string()))?;
    Ok(u64::from_le_bytes(buf))
}

fn read_string(file: &mut File) -> LsResult<String> {
    let len = read_u64(file)? as usize;
    if len > 16 * 1024 * 1024 {
        return Err(LsError::bad_request("GGUF 字符串过长"));
    }
    let mut buf = vec![0u8; len];
    file.read_exact(&mut buf)
        .map_err(|e| LsError::bad_request(e.to_string()))?;
    Ok(String::from_utf8_lossy(&buf).into_owned())
}

fn read_value(file: &mut File, ty: u32) -> LsResult<Value> {
    Ok(match ty {
        0 => json!(read_n::<1>(file)?[0]),
        1 => json!(read_n::<1>(file)?[0] as i8),
        2 => json!(u16::from_le_bytes(read_n::<2>(file)?)),
        3 => json!(i16::from_le_bytes(read_n::<2>(file)?)),
        4 => json!(read_u32(file)?),
        5 => json!(read_u32(file)? as i32),
        6 => json!(f32::from_le_bytes(read_n::<4>(file)?)),
        7 => json!(read_n::<1>(file)?[0] != 0),
        8 => json!(read_string(file)?),
        9 => {
            let inner = read_u32(file)?;
            let n = read_u64(file)?;
            for _ in 0..n.min(1_000_000) {
                skip_value(file, inner)?;
            }
            json!(format!("array[{n}]"))
        }
        10 => json!(read_u64(file)?),
        11 => json!(read_u64(file)? as i64),
        12 => json!(f64::from_le_bytes(read_n::<8>(file)?)),
        other => {
            return Err(LsError::bad_request(format!("未知 GGUF 类型 {other}")));
        }
    })
}

fn skip_value(file: &mut File, ty: u32) -> LsResult<()> {
    match ty {
        0 | 1 | 7 => {
            file.seek(SeekFrom::Current(1)).map_err(io_err)?;
        }
        2 | 3 => {
            file.seek(SeekFrom::Current(2)).map_err(io_err)?;
        }
        4 | 5 | 6 => {
            file.seek(SeekFrom::Current(4)).map_err(io_err)?;
        }
        8 => {
            let len = read_u64(file)?;
            file.seek(SeekFrom::Current(len as i64)).map_err(io_err)?;
        }
        9 => {
            let inner = read_u32(file)?;
            let n = read_u64(file)?;
            for _ in 0..n.min(1_000_000) {
                skip_value(file, inner)?;
            }
        }
        10 | 11 | 12 => {
            file.seek(SeekFrom::Current(8)).map_err(io_err)?;
        }
        other => return Err(LsError::bad_request(format!("未知 GGUF 类型 {other}"))),
    }
    Ok(())
}

fn read_n<const N: usize>(file: &mut File) -> LsResult<[u8; N]> {
    let mut buf = [0u8; N];
    file.read_exact(&mut buf)
        .map_err(|e| LsError::bad_request(e.to_string()))?;
    Ok(buf)
}

fn io_err(e: std::io::Error) -> LsError {
    LsError::bad_request(e.to_string())
}
