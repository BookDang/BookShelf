// Định dạng riêng của dự án, xem CONTRIBUTING.md mục 3
const ICONS = {
  feat: "✨",
  fix: "🐛",
  docs: "📝",
  refactor: "♻️",
  test: "✅",
  build: "📦",
  ci: "👷",
  chore: "🔧",
};
const SCOPES = ["web", "api", "nginx", "postgres", "compose"];
const HEADER =
  /^(?<type>[a-z]+)(?:\((?<scope>[a-z]+)\))?\(#[1-9]\d*\): (?<icon>\S+) (?<subject>\S.*)$/u;

function checkHeader({ header }) {
  const match = HEADER.exec(header ?? "");
  if (!match) return [false, "tiêu đề phải có dạng: feat(api)(#4): ✨ mô tả"];

  const { type, scope, icon, subject } = match.groups;
  if (!Object.hasOwn(ICONS, type)) {
    return [false, `type phải là một trong: ${Object.keys(ICONS).join(", ")}`];
  }
  if (scope && !SCOPES.includes(scope)) {
    return [false, `scope phải là một trong: ${SCOPES.join(", ")}`];
  }
  if (icon !== ICONS[type]) return [false, `icon của ${type} phải là ${ICONS[type]}`];
  if (/^\p{Lu}/u.test(subject)) return [false, "mô tả phải viết thường chữ đầu"];
  if (/\.$/.test(subject)) return [false, "mô tả không có dấu chấm cuối câu"];
  if (/\(#\d+\)$/.test(subject)) return [false, "xóa số ở cuối tiêu đề, chỉ giữ số issue"];
  return [true];
}

function checkAiSignature({ raw }) {
  const hasSignature =
    /^(co-authored-by:.*(claude|copilot|anthropic|openai)|.*generated with)/im.test(raw ?? "");
  return [!hasSignature, "không thêm chữ ký AI"];
}

export default {
  plugins: [{ rules: { "project-header": checkHeader, "no-ai-signature": checkAiSignature } }],
  rules: {
    "project-header": [2, "always"],
    "no-ai-signature": [2, "always"],
    "header-max-length": [1, "always", 72],
  },
};
