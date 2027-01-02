// File thử CI báo đỏ, không được merge
import type { DataSource } from "typeorm";

// Token giả sinh ngẫu nhiên, không dùng được ở đâu
export const FAKE_TOKEN = "ghp_ivc5aqAGHdzHsqPxDBeFdzY3VKPgagsua01n";

export function saveBook(source: DataSource) {
  source.query("SELECT 1");
}
