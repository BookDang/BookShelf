import { execFileSync } from "node:child_process";

// Định dạng riêng của dự án, xem CONTRIBUTING.md mục 2 và 3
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
  /^(?<type>[a-z]+)(?:\((?<scope>[a-z]+)\))?\(#(?<issue>[1-9]\d*)\): (?<icon>\S+) (?<subject>\S.*)$/u;

const AI_TOOLS =
  "claude|anthropic|codex|openai|chatgpt|gpt-\\d|copilot|cursor|cursoragent|gemini|devin|aider|windsurf";
// Ví dụ: Co-Authored-By: Claude <noreply@anthropic.com>
const AI_TRAILER = new RegExp(
  `^(co-authored|signed-off|assisted|generated)-by:.*\\b(${AI_TOOLS})\\b`,
  "im",
);
// Ví dụ: 🤖 Generated with [Claude Code](https://claude.com/claude-code)
const AI_GENERATED_LINE = new RegExp(
  `^[^\\p{L}\\n]*(generated|created|made|written) (with|by|using) \\[?(\\w+ )?(${AI_TOOLS})\\b`,
  "imu",
);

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

// Nhánh không có dạng issue-<số>, ví dụ develop, thì không có số để so sánh
function checkIssueNumber({ header }, _when, branch) {
  const branchIssue = /^issue-([1-9]\d*)$/.exec(branch ?? "")?.[1];
  const commitIssue = HEADER.exec(header ?? "")?.groups.issue;
  // Tiêu đề sai định dạng đã được project-header báo lỗi
  if (!branchIssue || !commitIssue) return [true];

  return [commitIssue === branchIssue, `số issue phải là #${branchIssue} theo nhánh ${branch}`];
}

function checkAiSignature({ raw }) {
  const message = raw ?? "";
  const hasSignature = AI_TRAILER.test(message) || AI_GENERATED_LINE.test(message);
  return [!hasSignature, "không thêm chữ ký AI"];
}

// Pull request trên CI chạy ở detached HEAD nên lấy tên nhánh nguồn từ GitHub Actions
function getBranch() {
  if (process.env.GITHUB_HEAD_REF) return process.env.GITHUB_HEAD_REF;
  return execFileSync("git", ["branch", "--show-current"], { encoding: "utf8" }).trim();
}

export default {
  // Mặc định commitlint bỏ qua các commit như "Merge ...", "Revert ...", "fixup! ..."
  defaultIgnores: false,
  plugins: [
    {
      rules: {
        "project-header": checkHeader,
        "issue-matches-branch": checkIssueNumber,
        "no-ai-signature": checkAiSignature,
      },
    },
  ],
  rules: {
    "project-header": [2, "always"],
    "issue-matches-branch": [2, "always", getBranch()],
    "no-ai-signature": [2, "always"],
    "header-max-length": [1, "always", 72],
  },
};
