type Variables = Record<string, string | undefined>;

export function loadEnvironment(variables: Variables = process.env) {
  const errors: string[] = [];

  const required = (name: string) => {
    const value = variables[name] ?? "";
    if (!value.trim()) errors.push(`${name}: chưa đặt`);
    return value;
  };

  const port = (name: string) => {
    const value = required(name);
    const number = Number(value);
    if (value.trim() && !(Number.isInteger(number) && number >= 1 && number <= 65535)) {
      errors.push(`${name}: phải là số nguyên từ 1 đến 65535`);
    }
    return number;
  };

  const environment = {
    database: {
      host: required("DB_HOST"),
      port: port("DB_PORT"),
      user: required("DB_USER"),
      password: required("DB_PASSWORD"),
      name: required("DB_NAME"),
    },
  };

  // Báo mọi lỗi trong một lần, chỉ nêu tên biến để không lộ mật khẩu
  if (errors.length > 0) {
    throw new Error(`Biến môi trường không hợp lệ:\n- ${errors.join("\n- ")}`);
  }

  return environment;
}
