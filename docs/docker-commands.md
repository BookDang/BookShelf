# Ghi chú lệnh Docker

Chạy lệnh ở thư mục gốc của repo, nơi có `compose.yaml`. Ký hiệu ⚠️ là lệnh xóa dữ liệu không khôi phục được.

## Lệnh ngắn

Các script trong `package.json` ở thư mục gốc, dùng cho việc hằng ngày:

| Lệnh ngắn       | Lệnh đầy đủ                             | Tác dụng                                             |
| --------------- | --------------------------------------- | ---------------------------------------------------- |
| `pnpm start`    | `docker compose up --build -d --wait`   | Build lại image, chạy nền, chờ các service `healthy` |
| `pnpm stop`     | `docker compose stop`                   | Dừng container, giữ nguyên dữ liệu                   |
| `pnpm logs`     | `docker compose logs -f --tail 100`     | Theo dõi log của mọi service, `Ctrl+C` để thoát      |
| `pnpm logs api` | `docker compose logs -f --tail 100 api` | Chỉ theo dõi log của `api`                           |

Không dùng `pnpm up` để chạy service, vì đó là lệnh cập nhật dependency của pnpm.

Ngoài Docker, `pnpm check` chạy các kiểm tra của job "Chất lượng code" trên máy. Khi sửa danh sách lệnh trong `ci.yml`, sửa cả script này.

## Chạy và dừng

| Lệnh                                  | Tác dụng                                            |
| ------------------------------------- | --------------------------------------------------- |
| `docker compose config --quiet`       | Kiểm tra cú pháp và biến môi trường, không chạy gì  |
| `docker compose up -d --wait`         | Chạy nền, chờ đến khi các service `healthy`         |
| `docker compose up --build -d --wait` | Như trên, build lại image trước khi chạy            |
| `docker compose stop`                 | Dừng container, không xóa                           |
| `docker compose start`                | Chạy lại container đã dừng                          |
| `docker compose restart postgres`     | Khởi động lại một service, **không** đọc lại `.env` |
| `docker compose down`                 | Xóa container và network, giữ volume                |
| ⚠️ `docker compose down -v`           | Như trên và xóa cả volume, mất dữ liệu database     |

Sau khi sửa `.env` hoặc `compose.yaml`, chạy lại `docker compose up -d --wait` để áp dụng.

## Xem trạng thái

| Lệnh                                         | Tác dụng                                              |
| -------------------------------------------- | ----------------------------------------------------- |
| `docker compose ps`                          | Container của project này                             |
| `docker compose ls -a`                       | Mọi project Compose trên máy, kể cả đã dừng           |
| `docker compose logs -f --tail 100 postgres` | 100 dòng log cuối và theo dõi tiếp, `Ctrl+C` để thoát |
| `docker compose port postgres 5432`          | Địa chỉ và cổng mở trên máy                           |
| `docker inspect bookshelf-postgres-1`        | Toàn bộ cấu hình và trạng thái của container          |
| `docker stats`                               | CPU và RAM đang dùng                                  |
| `docker system df`                           | Dung lượng image, container, volume, build cache      |

## Làm việc với Postgres

```powershell
# Mở psql, gõ \q để thoát
docker compose exec postgres psql -U bookshelf -d bookshelf

# Chạy một câu SQL
docker compose exec postgres psql -U bookshelf -d bookshelf -c "SELECT version();"

# Mở shell trong container
docker compose exec postgres bash
```

## Dọn dẹp

Xem trước khi xóa:

```powershell
docker ps -a
docker images
docker volume ls
docker buildx history ls
```

| Lệnh                                  | Xóa                                                                         |
| ------------------------------------- | --------------------------------------------------------------------------- |
| `docker container prune`              | Mọi container đã dừng                                                       |
| `docker image prune -a`               | Mọi image không có container nào dùng                                       |
| `docker network prune`                | Mọi network không dùng                                                      |
| `docker builder prune -a`             | Build cache                                                                 |
| `docker buildx history rm --all`      | Lịch sử và log trong tab Builds của Docker Desktop                          |
| ⚠️ `docker volume rm <tên>`           | Một volume cùng dữ liệu bên trong                                           |
| ⚠️ `docker volume prune -a`           | Mọi volume không có container nào dùng                                      |
| ⚠️ `docker system prune -a --volumes` | Container đã dừng, network, image, build cache và volume ẩn danh không dùng |

Lưu ý:

- Các lệnh `prune` tác động đến **mọi project trên máy**, không chỉ BookShelf.
- Sau `docker compose down`, volume của project được tính là không dùng, nên `docker volume prune -a` sẽ xóa nó.
- Image tải từ Docker Hub có thể tải lại. Image tự build chỉ tạo lại được khi còn source và Dockerfile.

## Tài liệu

- [Lệnh docker compose](https://docs.docker.com/reference/cli/docker/compose/)
- [Dọn dẹp Docker](https://docs.docker.com/engine/manage-resources/pruning/)
- [Kịch bản test của dự án](test-docker-compose.md)
