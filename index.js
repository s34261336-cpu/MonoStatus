const { Bot } = require("node-telegram-bot-api");

const SITE_URL = "bot-1796412746-9253-lubluboga301-gmail-c.bothost.tech";
const CHECK_INTERVAL_MS = 240_000;
const REQUEST_TIMEOUT_MS = 15_000;

const BOT_TOKEN = process.env.BOT_TOKEN?.trim();
const ADMIN_ID = process.env.ADMIN_ID?.trim();

if (!BOT_TOKEN || !ADMIN_ID) {
  const missingVariables = [
    !BOT_TOKEN && "BOT_TOKEN",
    !ADMIN_ID && "ADMIN_ID",
  ].filter(Boolean);

  console.error(
    `Missing required environment variables: ${missingVariables.join(", ")}`,
  );
  process.exit(1);
}

const bot = new Bot(BOT_TOKEN);

bot.command("start", async (context) => {
  await context.reply("Бот-MonoStatus запущен. Слежу за сайтом");
});

bot.catch((error) => {
  console.error("Telegram update handler failed:", error.name || "unknown error");
});

async function pingSite() {
  try {
    const response = await fetch(SITE_URL, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status !== 200) {
      throw new Error(`HTTP_${response.status}`);
    }
  } catch (error) {
    const reason =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.message.startsWith("HTTP_"))
        ? error.name === "TimeoutError"
          ? "REQUEST_TIMEOUT"
          : error.message
        : "SITE_CHECK_FAILED";

    console.error("Site check failed:", reason);

    try {
      await bot.api.sendMessage({
        chat_id: ADMIN_ID,
        text: "⚠️ Сайт упал!",
      });
    } catch {
      console.error("Could not send the site-down alert to Telegram.");
    }
  }
}

setInterval(pingSite, CHECK_INTERVAL_MS);

bot.startPolling().catch((error) => {
  console.error("Telegram polling could not start:", error.name || "unknown error");
  process.exitCode = 1;
});
