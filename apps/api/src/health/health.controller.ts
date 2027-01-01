import { setTimeout } from "node:timers/promises";
import { Controller, Get, Logger, ServiceUnavailableException } from "@nestjs/common";
import { DataSource } from "typeorm";

const TIMEOUT_MS = 2000;

@Controller("health")
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly dataSource: DataSource) {}

  // Tiến trình còn sống, không kiểm tra database
  @Get("live")
  checkLive() {
    return { status: "ok" };
  }

  // Sẵn sàng nhận request, cần database hoạt động
  @Get("ready")
  async checkReady() {
    try {
      await Promise.race([this.dataSource.query("SELECT 1"), this.failAfterTimeout()]);
      return { status: "ok", database: "up" };
    } catch (error) {
      // Chi tiết lỗi chỉ ghi vào log, không trả về cho client
      this.logger.error(`Không kết nối được database: ${String(error)}`);
      throw new ServiceUnavailableException({ status: "error", database: "down" });
    }
  }

  private async failAfterTimeout() {
    await setTimeout(TIMEOUT_MS);
    throw new Error(`quá ${TIMEOUT_MS} ms không phản hồi`);
  }
}
