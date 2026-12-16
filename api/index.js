import app from "../server/src/app.js";
import { connectDB } from "../server/src/db.js"; // sesuaikan nama fungsinya

export default async function handler(req, res) {
  await connectDB();
  return app(req, res);
}
