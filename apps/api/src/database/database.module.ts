import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { loadEnvironment } from "../config/environment.js";

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        const { database } = loadEnvironment();

        return {
          type: "postgres" as const,
          host: database.host,
          port: database.port,
          username: database.user,
          password: database.password,
          database: database.name,
          // Không chờ vô hạn khi database không phản hồi
          connectTimeoutMS: 2000,
          // Không để TypeORM tự sửa bảng, có thể làm mất dữ liệu
          synchronize: false,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
