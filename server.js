require("dotenv").config();
require("express-async-errors");
const app = require("./backend/src/app");
const connectDB = require("./backend/src/config/db");
 
const PORT = process.env.PORT || 5000;
 
const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`\n Backend running at http://localhost:${PORT}`);
    console.log(` Environment: ${process.env.NODE_ENV}`);
  });
};
 
start();
 