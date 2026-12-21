
import json
import asyncio
import os
import edge_tts

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
NARRATION_FILE = os.path.join(BASE_DIR, "narration.json")
OUTPUT_DIR = os.path.join(BASE_DIR, "audio_output")

VOICE = "pt-BR-AntonioNeural"

async def generate_scene(scene):
    filename = f"scene_{scene['id']:02d}.mp3"
    filepath = os.path.join(OUTPUT_DIR, filename)

    communicate = edge_tts.Communicate(
        scene["text"],
        voice=VOICE,
        rate="+0%",
        volume="+0%"
    )

    await communicate.save(filepath)

    print(f"OK: {filename} gerado")

async def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    with open(NARRATION_FILE, "r", encoding="utf-8") as file:
        data = json.load(file)

    scenes = data["scenes"]

    for scene in scenes:
        await generate_scene(scene)

    print("\nTodos os 7 áudios foram gerados!")
    print(f"Pasta: {OUTPUT_DIR}")

if __name__ == "__main__":
    asyncio.run(main())
