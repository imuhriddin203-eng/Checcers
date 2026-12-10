import asyncio
import logging
from urllib.parse import quote
from aiogram import Bot, Dispatcher, types
from aiogram.filters import CommandStart, CommandObject
from aiogram.types import (
    InlineKeyboardMarkup,
    InlineKeyboardButton,
    WebAppInfo,
    MenuButtonWebApp,
)

BOT_TOKEN = "9119065945:AAG_melgAMroDZfmV6IBwyfwKVAvqLSjy3w"

# GitHub Pages saytingiz manzilini shu yerga yozing:
WEBAPP_URL = "https://SIZNING_USERNAME.github.io/shashka/"

logging.basicConfig(level=logging.INFO)
bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()
BOT_USERNAME = ""


@dp.message(CommandStart())
async def cmd_start(message: types.Message, command: CommandObject):
    user = message.from_user
    uid = user.id if user else 0
    first_name = user.first_name if (user and user.first_name) else "O'yinchi"

    query = f"?uid={uid}&uname={quote(first_name)}&bot={quote(BOT_USERNAME)}"
    if command.args:
        query += f"&room={quote(command.args)}"

    target_url = f"{WEBAPP_URL}{query}"
    btn_text = "🤝 Do'st xonasiga kirish" if command.args else "🎮 Shashka o'ynash"

    keyboard = InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text=btn_text,
                    web_app=WebAppInfo(url=target_url),
                )
            ]
        ]
    )

    text = (
        f"Salom, <b>{first_name}</b>! 👋\n\n"
        + (
            f"Do'stingiz sizni <b>{command.args}</b> xonasiga shashka o'ynashga taklif qildi!"
            if command.args
            else "<b>Liquid Glass Shashka</b> o'yiniga xush kelibsiz. Boshlash uchun tugmani bosing:"
        )
    )

    await message.answer(text, reply_markup=keyboard, parse_mode="HTML")


async def main():
    global BOT_USERNAME
    await bot.delete_webhook(drop_pending_updates=True)

    me = await bot.get_me()
    BOT_USERNAME = me.username or ""

    await bot.set_chat_menu_button(
        menu_button=MenuButtonWebApp(
            text="🎮 O'ynash",
            web_app=WebAppInfo(url=f"{WEBAPP_URL}?bot={quote(BOT_USERNAME)}"),
        )
    )

    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
