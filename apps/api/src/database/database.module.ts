import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: "postgres",
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      // Không chờ vô hạn khi database không phản hồi
      connectTimeoutMS: 2000,
      // Không để TypeORM tự sửa bảng, có thể làm mất dữ liệu
      synchronize: false,
    }),
  ],
})
export class DatabaseModule {}
