import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";

const app = await NestFactory.create(AppModule);

app.setGlobalPrefix("api");

// Khi Docker dừng container, đóng kết nối xong mới thoát
app.enableShutdownHooks();

await app.listen(3001);
