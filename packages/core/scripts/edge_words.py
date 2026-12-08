"""edge-tts 合成 + 时间边界：一次调用同时产出音频和 words.json。

为什么要自己写：`python -m edge_tts` CLI 只给音频/SRT，拿不到边界事件；而字幕对齐和画面节拍
（文案里的 `|` / `^`）都要时间点。

**边界精度说明（实测 edge-tts 7.3.1，Windows）**：
- 现在的服务只回 `SentenceBoundary`（整句一个边界），**不再回 `WordBoundary`**；
- 旧版 edge-tts 6.x 会发 WordBoundary，但客户端 token 已失效（403 handshake）；
- 所以这里：**句子边界用服务返回的真实时间**，句子内部按字/词权重分配，产出"伪词边界"。
  这对"哪句话从哪秒开始"是准的，对句内某个字是估算——已经在 docs/gaps.md 标黄（B2）。

用法：
  python edge_words.py --text "..." --voice zh-CN-YunjianNeural --rate +6% --pitch -2Hz \
      --media out.mp3 --words out.words.json

输出 words.json：
  {"precision":"sentence","words":[{"text":"…","t0":0.12,"t1":0.34,"sentence":0}, …],
   "sentences":[{"text":"…","t0":..,"t1":..}]}
"""

import argparse
import asyncio
import json
import re
import sys

import edge_tts

TICKS = 10_000_000  # 100 ns → 秒


def split_tokens(text: str):
    """把一句话切成"词/字"：CJK 单字，拉丁/数字按词。"""
    tokens = []
    for part in re.findall(r"[A-Za-z0-9']+|[^\s]", text):
        if part.strip():
            tokens.append(part)
    return tokens


def weight(token: str) -> int:
    """大致发音时长权重：CJK 1，拉丁按长度折算。"""
    if re.search(r"[A-Za-z0-9']", token):
        return max(1, round(len(token) * 0.6))
    return 1


async def synth(text: str, voice: str, rate: str, pitch: str, media: str, words_path: str) -> dict:
    communicate = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    sentences = []
    with open(media, "wb") as audio:
        async for chunk in communicate.stream():
            kind = chunk.get("type")
            if kind == "audio":
                audio.write(chunk["data"])
                continue
            if kind not in ("SentenceBoundary", "WordBoundary"):
                continue
            offset = chunk.get("offset", 0) / TICKS
            duration = chunk.get("duration", 0) / TICKS
            sentences.append(
                {
                    "text": chunk.get("text", ""),
                    "t0": round(offset, 3),
                    "t1": round(offset + duration, 3),
                    "kind": kind,
                }
            )

    # 句内按权重分配到"伪词"
    words = []
    for index, sentence in enumerate(sentences):
        tokens = split_tokens(sentence["text"])
        if not tokens:
            continue
        span = max(0.001, sentence["t1"] - sentence["t0"])
        total = sum(weight(token) for token in tokens)
        cursor = sentence["t0"]
        for token in tokens:
            piece = span * weight(token) / total
            words.append(
                {
                    "text": token,
                    "t0": round(cursor, 3),
                    "t1": round(cursor + piece, 3),
                    "sentence": index,
                }
            )
            cursor += piece

    precision = "word" if any(item["kind"] == "WordBoundary" for item in sentences) else "sentence"
    payload = {
        "precision": precision,
        "words": words,
        "sentences": [{key: value for key, value in item.items() if key != "kind"} for item in sentences],
    }
    with open(words_path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False)
    print(f"ok precision={precision} sentences={len(sentences)} words={len(words)}", file=sys.stderr)
    return payload


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--text", required=True)
    parser.add_argument("--voice", required=True)
    parser.add_argument("--rate", default="+0%")
    parser.add_argument("--pitch", default="+0Hz")
    parser.add_argument("--media", required=True)
    parser.add_argument("--words", required=True)
    args = parser.parse_args()
    asyncio.run(synth(args.text, args.voice, args.rate, args.pitch, args.media, args.words))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
