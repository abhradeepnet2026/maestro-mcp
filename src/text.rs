//! Text matching — a faithful port of the maestro decision engine's tokenizer.
//!
//! `normalize` lowercases, maps every non-word char (except apostrophes and
//! hyphens) to a space, collapses whitespace and wraps the result in spaces so
//! phrase containment is a simple substring check with word boundaries.

/// Port of the original `normalize`: ` ${text.toLowerCase().replace(/[^\w\s'’-]/g,' ').replace(/\s+/g,' ')} `
pub fn normalize(text: &str) -> String {
    let mut out = String::with_capacity(text.len() + 2);
    out.push(' ');
    let mut last_space = true;
    for ch in text.chars() {
        let lower = ch.to_lowercase().next().unwrap_or(ch);
        let keep = lower.is_alphanumeric() || lower == '_' || lower == '\'' || lower == '\u{2019}' || lower == '-';
        if keep {
            out.push(lower);
            last_space = false;
        } else if !last_space {
            out.push(' ');
            last_space = true;
        }
    }
    if !last_space {
        out.push(' ');
    }
    if out == " " {
        out.push(' ');
    }
    out
}

/// Port of `containsPhrase`: matches ` phrase ` or ` phrases ` in normalized text.
pub fn contains_phrase(haystack: &str, phrase: &str) -> bool {
    let needle = format!(" {phrase} ");
    if haystack.contains(&needle) {
        return true;
    }
    let plural = format!(" {phrase}s ");
    haystack.contains(&plural)
}

/// Simple tokenization for the graph text index: lowercase alphanumeric runs.
pub fn tokens(text: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut cur = String::new();
    for ch in text.chars() {
        if ch.is_alphanumeric() {
            cur.push(ch.to_lowercase().next().unwrap_or(ch));
        } else if !cur.is_empty() {
            out.push(std::mem::take(&mut cur));
        }
    }
    if !cur.is_empty() {
        out.push(cur);
    }
    out
}


