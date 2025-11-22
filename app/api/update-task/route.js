// app/api/update-task/route.js
import { google } from "googleapis";

const SHEET_ID = "101-7_VSYwg9FczphJxZAbcLDHxeoHeKU3HZMaEaj3T0";
const SHEET_NAME = "Gantt + Tasks";

const GOOGLE_SERVICE_ACCOUNT_EMAIL =
  process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ||
  "gantt-sync@dineout-gantt.iam.gserviceaccount.com";

const GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY =
  process.env
  .GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");

export async function POST(req) {
  try {
    const body = await req.json();
    const { sheetRow, status, developerComment, clientComment } = body;

    if (!sheetRow) {
      return Response.json(
        { error: "sheetRow is required" },
        { status: 400 }
      );
    }

    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
      },
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });

    const sheets = google.sheets({ version: "v4", auth });

    // F = Status, G = Dev comment, H = Client comment
    const range = `'${SHEET_NAME}'!F${sheetRow}:H${sheetRow}`;

    const values = [[
      status || "",
      developerComment || "",
      clientComment || "",
    ]];

    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID,
      range,
      valueInputOption: "USER_ENTERED",
      requestBody: { values },
    });

    console.log("✅ Updated sheet row", sheetRow, "with", values[0]);

    return Response.json({ ok: true });
  } catch (err) {
    console.error("update-task error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
