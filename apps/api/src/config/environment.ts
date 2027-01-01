type Variables = Record<string, string | undefined>;

export function loadEnvironment(variables: Variables = process.env) {
  const errors: string[] = [];

  const readRequired = (name: string) => {
    const value = variables[name] ?? "";
    if (!value.trim()) errors.push(`${name}: chưa đặt`);
    return value;
  };

  const readPort = (name: string) => {
    const value = readRequired(name);
    const number = Number(value);
    if (value.trim() && !(Number.isInteger(number) && number >= 1 && number <= 65535)) {
      errors.push(`${name}: phải là số nguyên từ 1 đến 65535`);
    }
    return number;
  };

  const environment = {
    database: {
      host: readRequired("DB_HOST"),
      port: readPort("DB_PORT"),
      user: readRequired("DB_USER"),
      password: readRequired("DB_PASSWORD"),
      name: readRequired("DB_NAME"),
    },
  };

  // Báo mọi lỗi trong một lần, chỉ nêu tên biến để không lộ mật khẩu
  if (errors.length > 0) {
    throw new Error(`Biến môi trường không hợp lệ:\n- ${errors.join("\n- ")}`);
  }

  return environment;
}
