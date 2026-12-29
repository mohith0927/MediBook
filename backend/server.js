const app = require("./app");
const connectMongoDB = require("./config/mongodb");
const initializeSQLite = require("./config/sqlite");
const { port } = require("./config/environment");

const startServer = async () => {
  await connectMongoDB();
  await initializeSQLite();

  app.listen(port, () => {
    console.log(`MediBook server running on port ${port}`);
  });
};

startServer().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
