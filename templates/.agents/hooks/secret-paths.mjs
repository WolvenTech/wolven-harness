const SECRET_EXTENSIONS = ['.pem', '.key', '.p12', '.pfx', '.keystore'];
const SECRET_BASENAMES = new Set(['.npmrc', '.netrc']);
const SSH_KEY_PREFIXES = ['id_rsa', 'id_ed25519'];
const SECRET_FOLDERS = new Set(['.ssh', '.aws']);
const SAFE_BASENAMES = new Set(['.env.example']);
const SHELL_OPERATORS = new Set([';', '|', '&', '<', '>', '(', ')']);
const MAX_BRACE_ALTERNATIVES = 256;

function stripQuotes(value) {
  const first = value[0];
  if (value.length >= 2 && (first === '"' || first === "'") && value.at(-1) === first) return value.slice(1, -1);
  return value;
}

/** Index of the `}` closing the `{` at `open`, with the top-level comma positions, or null when unclosed. */
function braceGroup(word, open) {
  const commas = [];
  let depth = 0;
  for (let i = open; i < word.length; i++) {
    if (word[i] === '{') depth++;
    else if (word[i] === '}' && --depth === 0) return { close: i, commas };
    else if (word[i] === ',' && depth === 1) commas.push(i);
  }
  return null;
}

/**
 * Expands the `{a,b}` groups of one word, nested groups included, into its
 * alternatives. A group without a top-level comma stays literal. Returns null
 * when the expansion would pass 256 alternatives.
 */
export function expandBraces(word) {
  for (let i = 0; i < word.length; i++) {
    if (word[i] !== '{') continue;
    const group = braceGroup(word, i);
    if (!group || group.commas.length === 0) continue;
    const bounds = [i, ...group.commas, group.close];
    const rests = expandBraces(word.slice(group.close + 1));
    if (!rests) return null;
    const out = [];
    for (let b = 0; b < bounds.length - 1; b++) {
      const inner = expandBraces(word.slice(bounds[b] + 1, bounds[b + 1]));
      if (!inner) return null;
      for (const alt of inner) {
        for (const rest of rests) {
          out.push(`${word.slice(0, i)}${alt}${rest}`);
          if (out.length > MAX_BRACE_ALTERNATIVES) return null;
        }
      }
    }
    return out;
  }
  return [word];
}

function isEnvFile(base) {
  // why: a glob such as `.env*` expands to `.env` itself, so it is treated as one.
  return base === '.env' || base.startsWith('.env.') || /^\.env[*?[]/.test(base);
}

/**
 * True when `p` names a secret-shaped file or folder: a key or certificate,
 * an SSH key, a `.env` file other than `.env.example`, `.npmrc`, `.netrc`,
 * or anything under a `.ssh`, `.aws` or `.config/gcloud` folder. Globs count,
 * so `*.pem` is secret-shaped too. Brace alternatives count, so `{x.pem,y}`
 * is secret-shaped, and a word past 256 alternatives is treated as secret.
 */
export function isSecretPath(p) {
  if (typeof p !== 'string') return false;
  const alternatives = expandBraces(stripQuotes(p.trim()));
  if (alternatives === null) return true;
  return alternatives.some(isSecretAlternative);
}

function isSecretAlternative(p) {
  const segments = p
    .replaceAll('\\', '/')
    .split('/')
    .filter((segment) => segment !== '');
  if (segments.length === 0) return false;

  const lower = segments.map((segment) => segment.toLowerCase());
  const base = lower.at(-1);
  if (SAFE_BASENAMES.has(base)) return false;
  if (isEnvFile(base) || SECRET_BASENAMES.has(base)) return true;
  if (SECRET_EXTENSIONS.some((ext) => base.endsWith(ext))) return true;
  if (SSH_KEY_PREFIXES.some((prefix) => base.startsWith(prefix))) return true;
  return lower.some(
    (segment, i) => SECRET_FOLDERS.has(segment) || (segment === '.config' && lower[i + 1] === 'gcloud'),
  );
}

/** Splits a shell command into words, honouring quotes and backslashes; operators separate words. */
export function shellTokens(command) {
  const tokens = [];
  let current = '';
  let started = false;
  let quote = null;
  const flush = () => {
    if (started) tokens.push(current);
    current = '';
    started = false;
  };

  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    if (quote) {
      if (ch === quote) quote = null;
      else if (ch === '\\' && quote === '"' && i + 1 < command.length) current += command[++i];
      else current += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      started = true;
    } else if (ch === '\\' && i + 1 < command.length) {
      current += command[++i];
      started = true;
    } else if (/\s/.test(ch) || SHELL_OPERATORS.has(ch)) {
      flush();
    } else {
      current += ch;
      started = true;
    }
  }
  flush();
  return tokens;
}

/**
 * True when any word of a shell command, the value side of a `--opt=value`
 * or `VAR=value` word, or the colon tail (the text after the last `:`) of
 * either, is a secret-shaped path, so `git show HEAD:.env` and
 * `scp host:.env -` are refused.
 * Deliberately word-based: `ls id_rsa` is refused along with `cat id_rsa`.
 */
export function commandTouchesSecret(command) {
  if (typeof command !== 'string') return false;
  const tokens = shellTokens(command);
  for (let i = 0; i < tokens.length; i++) {
    // why: a `node -e` argument is code, not a file path, so `.key` there is a property access.
    if (i > 0 && (tokens[i - 1] === '-e' || tokens[i - 1] === '--eval')) continue;
    const token = tokens[i];
    const eq = token.indexOf('=');
    const forms = eq === -1 ? [token] : [token, token.slice(eq + 1)];
    if (forms.some((form) => isSecretPath(form) || isSecretPath(form.slice(form.lastIndexOf(':') + 1)))) return true;
  }
  return false;
}
