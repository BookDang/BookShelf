# Kịch bản test Docker Compose

Kịch bản kiểm tra môi trường local chạy bằng [compose.yaml](../compose.yaml). Phần A dành cho `postgres`, phần B bổ sung dần khi có thêm service.

## Chuẩn bị

- Docker Desktop đang chạy, cổng `5432` chưa bị chiếm.
- Chạy lệnh trong PowerShell, ở thư mục gốc của repo.
- Chạy các bước theo thứ tự, vì bước sau dùng kết quả của bước trước.
- Lệnh mẫu dùng user và database `bookshelf` như trong `.env.example`.

> ⚠️ T8 xóa toàn bộ dữ liệu trong database local. Bỏ qua bước này nếu cần giữ dữ liệu.

## Phần A: `postgres`

### T1. Thiếu cấu hình

Thực hiện khi chưa có file `.env`.

```powershell
docker compose config --quiet
$LASTEXITCODE
```

**Đạt khi:** báo thiếu `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` và mã thoát là `1`.

### T2. Khởi động

Tạo `.env`, rồi đổi mật khẩu trong file này. Mật khẩu chỉ nên gồm chữ và số.

```powershell
Copy-Item .env.example .env
```

Sau khi đổi mật khẩu:

```powershell
docker compose up -d --wait
docker compose ps
```

**Đạt khi:** `postgres` có trạng thái `healthy`.

### T3. Cổng chỉ mở trên máy local

```powershell
docker compose port postgres 5432
```

**Đạt khi:** kết quả là `127.0.0.1:5432`, không phải `0.0.0.0:5432`.

### T4. Kiểm tra mật khẩu

Chạy hai lần, một lần với mật khẩu đúng và một lần với mật khẩu sai.

```powershell
docker compose exec -e PGPASSWORD=<mật-khẩu> postgres psql -h postgres -U bookshelf -d bookshelf -c "SELECT 1;"
```

Cần có `-h postgres`, vì image cho phép kết nối từ `localhost` bên trong container mà không hỏi mật khẩu.

**Đạt khi:** mật khẩu đúng trả về `1`, mật khẩu sai báo `password authentication failed`.

### T5. Giữ dữ liệu khi tạo lại container

```powershell
docker compose exec postgres psql -U bookshelf -d bookshelf -c "CREATE TABLE thu AS SELECT 1 AS id;"
docker compose down
docker compose up -d --wait
docker compose exec postgres psql -U bookshelf -d bookshelf -c "SELECT * FROM thu;"
```

**Đạt khi:** bảng `thu` còn 1 dòng, vì `docker compose down` không xóa volume.

### T6. Tự chạy lại khi tiến trình dừng

```powershell
docker compose exec postgres bash -c 'kill -INT 1'
Start-Sleep 15
docker compose ps
docker inspect -f '{{.RestartCount}}' bookshelf-postgres-1
```

**Đạt khi:** `postgres` trở lại `healthy` và `RestartCount` là `1`.

### T7. Đổi mật khẩu trong `.env`

Sửa `POSTGRES_PASSWORD` trong `.env`, chạy lệnh dưới, rồi lặp lại T4 với mật khẩu cũ và mật khẩu mới.

```powershell
docker compose up -d --wait
```

**Đạt khi:** mật khẩu cũ vẫn đúng, mật khẩu mới bị từ chối. Postgres chỉ đọc `POSTGRES_PASSWORD` khi volume còn trống.

### T8. Xóa volume

```powershell
docker compose down -v
docker compose up -d --wait
docker compose exec postgres psql -U bookshelf -d bookshelf -c "SELECT * FROM thu;"
```

Sau đó lặp lại T4 với mật khẩu mới.

**Đạt khi:** báo `relation "thu" does not exist` và mật khẩu mới dùng được.

## Phần B: các service tiếp theo

Lệnh cụ thể sẽ được bổ sung khi từng service được thêm vào `compose.yaml`.

| Mã  | Service | Kiểm tra                                         | Đạt khi                                     |
| --- | ------- | ------------------------------------------------ | ------------------------------------------- |
| T9  | `api`   | Gọi `/api/health`                                | HTTP 200, báo đã kết nối DB                 |
| T10 | `api`   | Dừng `postgres` rồi gọi lại `/api/health`        | Báo lỗi DB, `api` không bị tắt              |
| T11 | `web`   | Mở trang chủ                                     | Trả về trang Next.js                        |
| T12 | `nginx` | Gọi `localhost:8080/` và `localhost:8080/api/health` | Vào đúng `web` và `api`                 |
| T13 | `nginx` | Gọi thẳng cổng `3000` và `3001` từ máy local     | Không kết nối được                          |
| T14 | Tất cả  | `docker compose down`, rồi `docker compose up --build -d --wait` | Cả 4 service `healthy`, dữ liệu còn nguyên |
