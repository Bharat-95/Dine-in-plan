// app/api/tasks/route.js
import { google } from "googleapis";

const SHEET_ID = "101-7_VSYwg9FczphJxZAbcLDHxeoHeKU3HZMaEaj3T0";
const SHEET_NAME = "Gantt + Tasks";

const GOOGLE_SERVICE_ACCOUNT_EMAIL = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY = process.env
  .GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");

export async function GET() {
  try {
    if (!GOOGLE_SERVICE_ACCOUNT_EMAIL || !GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY) {
      return Response.json(
        { error: "Missing Google credentials (.env.local)" },
        { status: 500 }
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

    // IMPORTANT — sheet name has SPACES and PLUS → must be quoted
    const range = `'${SHEET_NAME}'!A2:H9999`;

    const result = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range,
    });

    const rows = result.data.values || [];

    let idCounter = 1;
    let currentModule = "";
    let currentScreen = "";

    const tasks = [];

    rows.forEach((row = [], index) => {
      const [
        moduleName = "",
        screenName = "",
        feature = "",
        start = "",
        end = "",
        status = "",
        developerComment = "",
        clientComment = "",
      ] = row;

      // this is the REAL Google Sheets row
      const sheetRow = 2 + index;

      // skip empty rows
      if (!moduleName && !screenName && !feature) return;

      // skip duplicated header rows
      if (
        moduleName === "Module" &&
        screenName === "Screen" &&
        feature === "Feature"
      ) {
        return;
      }

      // maintain module/screen state
      if (moduleName) currentModule = moduleName;
      if (screenName) currentScreen = screenName;

      // feature is required to create a task
      if (!feature) return;

      const percentDone = status === "Completed" ? 100 : 0;

      tasks.push({
        id: idCounter++,
        sheetRow, // 🔥 CRITICAL — THIS FIXES YOUR ISSUE
        name: feature,
        moduleName: currentModule,
        screenName: currentScreen,
        startDate: start || end,
        duration: 1,
        percentDone,
        status,
        developerComment,
        clientComment,
      });
    });

    return Response.json({ tasks });
  } catch (err) {
    console.error("Sheets API error (/api/tasks):", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
