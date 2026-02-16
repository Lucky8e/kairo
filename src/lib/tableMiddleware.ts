import { createMiddleware } from "hono/factory";
import { Client, TablesDB, type TablesDB as TablesDBType } from "node-appwrite";

type TableType = {
  Variables: {
    tables: TablesDBType;
  };
};
export const tablesMiddleware = createMiddleware<TableType>(async (c, next) => {
  const client = new Client()
    .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
    .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT!)
    .setKey(process.env.NEXT_APPWRITE_KEY!);

  c.set("tables", new TablesDB(client));
  await next();
});
