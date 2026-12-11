import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL || "";
const isLocalDb =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");

const pool = new Pool({
    connectionString,
    ssl:
        process.env.NODE_ENV === "production" || !isLocalDb
            ? { rejectUnauthorized: false }
            : undefined,
});

export default pool;
