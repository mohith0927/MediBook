export const fileUrl = (filePath) => {
  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
  const serverUrl = apiUrl.replace(/\/api\/?$/, "");
  return `${serverUrl}${filePath}`;
};
