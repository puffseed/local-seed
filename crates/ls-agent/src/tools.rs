use ls_core::{now_rfc3339, LsError, LsResult};
use serde_json::{json, Value};

pub struct BuiltinResult {
    pub result: Value,
}

pub fn eval_calc(expr: &str) -> LsResult<BuiltinResult> {
    let cleaned: String = expr
        .chars()
        .filter(|c| c.is_ascii_digit() || matches!(c, '+' | '-' | '*' | '/' | '.' | '(' | ')' | ' '))
        .collect();
    if cleaned.trim().is_empty() {
        return Err(LsError::new("LS-5007", 422, "表达式为空或不含可计算字符"));
    }
    // 仅支持不含括号的左结合四则运算，避免引入脚本引擎。
    let mut tokens = tokenize(&cleaned)?;
    let value = parse_expr(&mut tokens)?;
    Ok(BuiltinResult {
        result: json!({ "value": value }),
    })
}

pub fn time_now() -> BuiltinResult {
    BuiltinResult {
        result: json!({ "now": now_rfc3339() }),
    }
}

#[derive(Debug, Clone)]
enum Tok {
    Num(f64),
    Op(char),
}

fn tokenize(input: &str) -> LsResult<Vec<Tok>> {
    let mut out = Vec::new();
    let chars: Vec<char> = input.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        let c = chars[i];
        if c.is_whitespace() {
            i += 1;
            continue;
        }
        if matches!(c, '+' | '-' | '*' | '/') {
            out.push(Tok::Op(c));
            i += 1;
            continue;
        }
        if c.is_ascii_digit() || c == '.' {
            let start = i;
            i += 1;
            while i < chars.len() && (chars[i].is_ascii_digit() || chars[i] == '.') {
                i += 1;
            }
            let s: String = chars[start..i].iter().collect();
            let n: f64 = s
                .parse()
                .map_err(|_| LsError::new("LS-5007", 422, format!("无法解析数字 {s}")))?;
            out.push(Tok::Num(n));
            continue;
        }
        return Err(LsError::new("LS-5007", 422, format!("不支持的字符 {c}")));
    }
    Ok(out)
}

fn parse_expr(tokens: &mut Vec<Tok>) -> LsResult<f64> {
    let mut i = 0;
    let mut values: Vec<f64> = Vec::new();
    let mut ops: Vec<char> = Vec::new();
    while i < tokens.len() {
        match tokens[i] {
            Tok::Num(n) => values.push(n),
            Tok::Op(op) => ops.push(op),
        }
        i += 1;
    }
    if values.len() != ops.len() + 1 {
        return Err(LsError::new("LS-5007", 422, "表达式不完整"));
    }
    // 先乘除
    let mut idx = 0;
    while idx < ops.len() {
        if ops[idx] == '*' || ops[idx] == '/' {
            let rhs = values.remove(idx + 1);
            let lhs = values[idx];
            values[idx] = if ops[idx] == '*' {
                lhs * rhs
            } else if rhs == 0.0 {
                return Err(LsError::new("LS-5007", 422, "除数不能为 0"));
            } else {
                lhs / rhs
            };
            ops.remove(idx);
        } else {
            idx += 1;
        }
    }
    let mut acc = values[0];
    for (op, rhs) in ops.into_iter().zip(values.into_iter().skip(1)) {
        acc = if op == '+' { acc + rhs } else { acc - rhs };
    }
    Ok(acc)
}
