"""
X Body Count Generator 🔥
A fun, viral meme generator for X (Twitter) handles.
Run: streamlit run app.py
"""

import io
import math
import random
import hashlib
import re

import streamlit as st
from PIL import Image, ImageDraw, ImageFont, ImageFilter

# ---------------------------------------------------------------------------
# Keywords & Categories
# ---------------------------------------------------------------------------

FLIRT_KEYWORDS = [
    "date", "bae", "crush", "dm", "ghost", "heartbreak", "love", "kiss",
    "boo", "wifey", "hubby", "situationship", "talking stage", "rizz",
    "flirt", "sexy", "hot", "daddy", "mommy", "thirst", "simp", "ship",
    "soulmate", "vibes", "netflix and chill", "hook up", "ex", "rebound",
    "❤️", "😍", "😘", "💋", "🥵", "💕", "💖", "🔥", "😏", "💀",
    "👀", "🍑", "🫦", "💘", "💗", "❣️", "heart", "lover", "romantic",
]

CATEGORIES = [
    {
        "triggers": ["space", "rocket", "mars", "moon", "nasa", "orbit", "star", "galaxy", "astro"],
        "title": "Interplanetary Heartbreaker 🚀",
        "theme": "space",
    },
    {
        "triggers": ["ai", "code", "dev", "engineer", "hack", "python", "javascript", "ml", "data", "tech", "software", "algorithm"],
        "title": "Sentient Heart Hacker 🤖",
        "theme": "tech",
    },
    {
        "triggers": ["crypto", "bitcoin", "web3", "nft", "blockchain", "eth", "defi", "token"],
        "title": "Decentralized Lover 🪙",
        "theme": "crypto",
    },
    {
        "triggers": ["gym", "fit", "gains", "protein", "lift", "workout", "muscle", "grind"],
        "title": "Gains Over Feelings 💪",
        "theme": "fitness",
    },
    {
        "triggers": ["music", "song", "rap", "sing", "album", "spotify", "beat", "producer"],
        "title": "Heartbreak on Repeat 🎵",
        "theme": "music",
    },
    {
        "triggers": ["politics", "vote", "democrat", "republican", "congress", "president", "policy"],
        "title": "Filibuster of Feelings 🏛️",
        "theme": "politics",
    },
    {
        "triggers": ["meme", "lol", "lmao", "ratio", "shitpost", "bruh", "ong", "ngl", "fr"],
        "title": "Certified Timeline Slayer 💀",
        "theme": "meme",
    },
    {
        "triggers": ["food", "cook", "chef", "eat", "recipe", "restaurant", "pizza", "sushi"],
        "title": "Serving Looks & Dishes 🍕",
        "theme": "food",
    },
    {
        "triggers": ["travel", "flight", "vacation", "beach", "passport", "adventure", "explore"],
        "title": "Ghost in Every Timezone ✈️",
        "theme": "travel",
    },
    {
        "triggers": ["ceo", "founder", "startup", "hustle", "grindset", "entrepreneur", "business"],
        "title": "CEO of Mixed Signals 📈",
        "theme": "business",
    },
    {
        "triggers": ["anime", "manga", "waifu", "otaku", "cosplay", "kawaii"],
        "title": "2D > 3D Heartbreaker 🌸",
        "theme": "anime",
    },
    {
        "triggers": ["game", "gaming", "gamer", "twitch", "stream", "fortnite", "valorant", "gg"],
        "title": "Rage Quit Your Heart 🎮",
        "theme": "gaming",
    },
]

DEFAULT_CATEGORY = {"title": "DM Destroyer 📩", "theme": "default"}


# ---------------------------------------------------------------------------
# Simulated profile fetching (snscrape/nitter are unreliable; we generate
# deterministic-but-fun data seeded from the handle so the same handle always
# gives the same result, but it still *feels* personalised).
# ---------------------------------------------------------------------------

def _seed_from_handle(handle: str) -> int:
    return int(hashlib.sha256(handle.lower().encode()).hexdigest(), 16)


def fetch_profile(handle: str) -> dict | None:
    """Try to fetch real data; fall back to deterministic simulation."""
    clean = handle.lstrip("@").strip()
    if not re.match(r"^[A-Za-z0-9_]{1,15}$", clean):
        return None

    # Attempt lightweight scrape via nitter/snscrape — wrapped in try/except
    # so the app always works even without network access.
    bio = ""
    tweets = []
    followers = 0
    real_data = False

    try:
        import snscrape.modules.twitter as sntwitter
        user_scraper = sntwitter.TwitterUserScraper(clean)
        entity = user_scraper.entity
        if entity:
            bio = entity.rawDescription or ""
            followers = entity.followersCount or 0
            real_data = True
        for i, tweet in enumerate(sntwitter.TwitterSearchScraper(f"from:{clean}").get_items()):
            if i >= 25:
                break
            tweets.append(tweet.rawContent)
    except Exception:
        pass

    if not real_data:
        # Deterministic simulation seeded by handle
        rng = random.Random(_seed_from_handle(clean))
        followers = rng.randint(50, 5_000_000)
        # Build a fake bio/tweets using random keywords so scoring still works
        pool = FLIRT_KEYWORDS + [
            "space", "ai", "code", "gym", "crypto", "meme", "travel",
            "music", "food", "gaming", "startup", "anime", "hustle",
        ]
        bio_words = rng.sample(pool, k=min(6, len(pool)))
        bio = " ".join(bio_words)
        for _ in range(25):
            tw = " ".join(rng.sample(pool, k=rng.randint(3, 8)))
            tweets.append(tw)

    return {
        "handle": clean,
        "bio": bio,
        "tweets": tweets,
        "followers": followers,
    }


# ---------------------------------------------------------------------------
# Scoring & categorisation
# ---------------------------------------------------------------------------

def calculate_score(profile: dict) -> int:
    text = (profile["bio"] + " " + " ".join(profile["tweets"])).lower()
    matches = sum(1 for kw in FLIRT_KEYWORDS if kw.lower() in text)
    rng = random.Random(_seed_from_handle(profile["handle"]))
    base = (matches * 5) + (profile["followers"] / 10_000) + rng.randint(1, 20)
    return max(5, min(150, int(base)))


def pick_category(profile: dict) -> dict:
    text = (profile["bio"] + " " + " ".join(profile["tweets"])).lower()
    best, best_count = DEFAULT_CATEGORY, 0
    for cat in CATEGORIES:
        count = sum(1 for t in cat["triggers"] if t in text)
        if count > best_count:
            best, best_count = cat, count
    return best


# ---------------------------------------------------------------------------
# Image generation (Pillow, neon-cyberpunk style)
# ---------------------------------------------------------------------------

def _glow_text(draw, xy, text, font, fill, glow_color, radius=4):
    """Draw text with a neon glow effect."""
    glow_img = Image.new("RGBA", draw.im.size, (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow_img)
    for dx in range(-radius, radius + 1):
        for dy in range(-radius, radius + 1):
            if dx * dx + dy * dy <= radius * radius:
                glow_draw.text((xy[0] + dx, xy[1] + dy), text, font=font, fill=glow_color)
    glow_img = glow_img.filter(ImageFilter.GaussianBlur(radius))
    draw._image = Image.alpha_composite(draw._image, glow_img)  # type: ignore[attr-defined]
    draw.text(xy, text, font=font, fill=fill)


def _draw_themed_overlay(draw, theme, w, h, rng):
    """Add fun themed shapes."""
    if theme == "space":
        for _ in range(25):
            x, y = rng.randint(0, w), rng.randint(0, h)
            r = rng.randint(1, 3)
            draw.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 180))
        # Planet
        cx, cy, pr = w - 70, 90, 30
        draw.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], outline=(0, 255, 255, 160), width=2)
        draw.arc([cx - pr - 15, cy - 8, cx + pr + 15, cy + 8], 0, 360, fill=(0, 255, 255, 100), width=1)
    elif theme == "tech":
        # Code rain columns
        for col in range(0, w, 30):
            length = rng.randint(3, 10)
            start_y = rng.randint(0, h // 2)
            for j in range(length):
                ch = chr(rng.randint(0x30, 0x39))
                alpha = max(40, 200 - j * 20)
                draw.text((col, start_y + j * 14), ch, fill=(0, 255, 70, alpha))
    elif theme == "fitness":
        for _ in range(6):
            x, y = rng.randint(20, w - 20), rng.randint(20, h - 20)
            draw.text((x, y), "💪", fill=(255, 255, 255, 120))
    elif theme == "crypto":
        for _ in range(8):
            x, y = rng.randint(20, w - 20), rng.randint(20, h - 20)
            r = rng.randint(8, 16)
            draw.ellipse([x - r, y - r, x + r, y + r], outline=(255, 215, 0, 120), width=1)
    elif theme == "music":
        for _ in range(10):
            x, y = rng.randint(10, w - 10), rng.randint(10, h - 10)
            draw.text((x, y), "♪", fill=(255, 100, 255, 140))
    elif theme == "anime":
        for _ in range(12):
            x, y = rng.randint(10, w - 10), rng.randint(10, h - 10)
            draw.text((x, y), "✿", fill=(255, 180, 220, 140))

    # Hearts for all themes
    for _ in range(8):
        x, y = rng.randint(10, w - 10), rng.randint(10, h - 10)
        sz = rng.randint(6, 14)
        draw.text((x, y), "♥", fill=(255, 0, 80, rng.randint(60, 160)))


def generate_image(handle: str, score: int, title: str, theme: str) -> Image.Image:
    W, H = 500, 700
    base = Image.new("RGBA", (W, H), (10, 5, 20, 255))
    draw = ImageDraw.Draw(base)

    # Gradient background
    for y in range(H):
        r = int(10 + 25 * (y / H))
        g = int(5 + 5 * (y / H))
        b = int(20 + 40 * (y / H))
        draw.line([(0, y), (W, y)], fill=(r, g, b))

    # Scan lines
    for y in range(0, H, 3):
        draw.line([(0, y), (W, y)], fill=(0, 0, 0, 30))

    # Themed overlays
    rng = random.Random(_seed_from_handle(handle))
    _draw_themed_overlay(draw, theme, W, H, rng)

    # Border glow
    for i in range(3):
        draw.rectangle([i, i, W - 1 - i, H - 1 - i], outline=(255, 0, 120, 120 - i * 30))

    # --- Text ---
    # We use default font since custom fonts aren't guaranteed
    try:
        font_big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 52)
        font_med = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 28)
        font_sm = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 20)
        font_xs = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
    except Exception:
        font_big = ImageFont.load_default()
        font_med = font_big
        font_sm = font_big
        font_xs = font_big

    # Top: handle
    handle_text = f"@{handle}"
    bbox = draw.textbbox((0, 0), handle_text, font=font_med)
    tw = bbox[2] - bbox[0]
    _glow_text(draw, ((W - tw) // 2, 30), handle_text, font_med,
               (0, 255, 255), (0, 255, 255, 60), 3)

    # Sub-header
    sub = "X BODY COUNT"
    bbox = draw.textbbox((0, 0), sub, font=font_sm)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, 75), sub, font=font_sm, fill=(255, 255, 255, 180))

    # Divider
    draw.line([(40, 110), (W - 40, 110)], fill=(255, 0, 120, 160), width=2)

    # Big score
    score_text = str(score)
    bbox = draw.textbbox((0, 0), score_text, font=font_big)
    tw = bbox[2] - bbox[0]
    # Double-layer glow for emphasis
    glow_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow_layer)
    for r in range(12, 0, -2):
        for dx in range(-r, r + 1, 2):
            for dy in range(-r, r + 1, 2):
                if dx * dx + dy * dy <= r * r:
                    glow_draw.text(((W - tw) // 2 + dx, 200 + dy), score_text,
                                   font=font_big, fill=(255, 0, 120, 15))
    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(6))
    base = Image.alpha_composite(base, glow_layer)
    draw = ImageDraw.Draw(base)
    draw.text(((W - tw) // 2, 200), score_text, font=font_big, fill=(255, 50, 150))

    # Label
    label = "BODY COUNT"
    bbox = draw.textbbox((0, 0), label, font=font_med)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, 270), label, font=font_med, fill=(255, 255, 255, 220))

    # Score bar
    bar_x, bar_y, bar_w, bar_h = 50, 320, W - 100, 18
    draw.rounded_rectangle([bar_x, bar_y, bar_x + bar_w, bar_y + bar_h],
                           radius=9, outline=(255, 255, 255, 60))
    fill_w = int(bar_w * min(score, 150) / 150)
    for x in range(fill_w):
        ratio = x / max(bar_w, 1)
        r = int(255 * ratio)
        g = int(50 * (1 - ratio))
        b = int(200 * (1 - ratio))
        draw.line([(bar_x + x, bar_y + 1), (bar_x + x, bar_y + bar_h - 1)],
                  fill=(r, g, b))

    # Scale labels
    draw.text((bar_x, bar_y + bar_h + 4), "5", font=font_xs, fill=(255, 255, 255, 120))
    draw.text((bar_x + bar_w - 20, bar_y + bar_h + 4), "150", font=font_xs, fill=(255, 255, 255, 120))

    # Vibe check descriptor
    if score < 20:
        vibe = "Innocent Energy"
    elif score < 50:
        vibe = "Casual Menace"
    elif score < 80:
        vibe = "Certified Player"
    elif score < 120:
        vibe = "Absolute Menace"
    else:
        vibe = "Legendary Heartbreaker"
    bbox = draw.textbbox((0, 0), vibe, font=font_sm)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, 365), vibe, font=font_sm, fill=(255, 200, 50))

    # Divider
    draw.line([(40, 410), (W - 40, 410)], fill=(255, 0, 120, 160), width=1)

    # Category title
    # Wrap if long
    bbox = draw.textbbox((0, 0), title, font=font_med)
    tw = bbox[2] - bbox[0]
    if tw > W - 40:
        # Split roughly in half
        mid = len(title) // 2
        sp = title.rfind(" ", 0, mid + 5)
        if sp == -1:
            sp = mid
        line1, line2 = title[:sp], title[sp:].strip()
        bbox1 = draw.textbbox((0, 0), line1, font=font_med)
        bbox2 = draw.textbbox((0, 0), line2, font=font_med)
        draw.text(((W - (bbox1[2] - bbox1[0])) // 2, 430), line1, font=font_med, fill=(0, 255, 200))
        draw.text(((W - (bbox2[2] - bbox2[0])) // 2, 465), line2, font=font_med, fill=(0, 255, 200))
    else:
        draw.text(((W - tw) // 2, 440), title, font=font_med, fill=(0, 255, 200))

    # Fire emoji row
    fires = "🔥" * min(score // 15 + 1, 10)
    bbox = draw.textbbox((0, 0), fires, font=font_sm)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, 510), fires, font=font_sm, fill=(255, 255, 255))

    # Bottom stats
    draw.line([(40, 560), (W - 40, 560)], fill=(255, 255, 255, 40), width=1)
    stat_y = 575
    draw.text((50, stat_y), f"Risk Level: {'🟢' if score < 30 else '🟡' if score < 70 else '🔴'} {'Low' if score < 30 else 'Medium' if score < 70 else 'HIGH'}",
              font=font_xs, fill=(200, 200, 200))
    draw.text((50, stat_y + 22), f"DM Danger: {'Safe' if score < 40 else 'Proceed w/ Caution' if score < 90 else '☠️ FATAL'}",
              font=font_xs, fill=(200, 200, 200))

    # Footer
    footer = "xbodycount.app • 100% fake & fun"
    bbox = draw.textbbox((0, 0), footer, font=font_xs)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, H - 30), footer, font=font_xs, fill=(120, 120, 120))

    return base


# ---------------------------------------------------------------------------
# Streamlit App
# ---------------------------------------------------------------------------

def main():
    st.set_page_config(page_title="X Body Count 🔥", page_icon="🔥", layout="centered")

    st.markdown(
        """
        <style>
        .stApp {background: linear-gradient(180deg, #0a0515 0%, #1a0a2e 100%);}
        h1, h2, h3, p, label, .stMarkdown {color: #ffffff !important;}
        .stTextInput > div > div > input {
            background: #1a0a2e; color: #0ff; border: 1px solid #ff0078;
            border-radius: 8px; font-size: 1.1rem;
        }
        div.stButton > button {
            background: linear-gradient(90deg, #ff0078, #ff00ff);
            color: white; border: none; border-radius: 8px;
            font-size: 1.1rem; font-weight: bold; width: 100%;
            padding: 0.6rem;
        }
        div.stButton > button:hover {background: linear-gradient(90deg, #ff00ff, #ff0078);}
        .disclaimer {
            text-align: center; color: #666 !important; font-size: 0.8rem;
            margin-top: 2rem; padding: 1rem;
            border-top: 1px solid #333;
        }
        </style>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("<h1 style='text-align:center;'>🔥 X Body Count 🔥</h1>", unsafe_allow_html=True)
    st.markdown(
        "<p style='text-align:center; color:#aaa !important;'>Enter an X handle and discover their totally scientific™ body count</p>",
        unsafe_allow_html=True,
    )

    col1, col2 = st.columns([3, 1])
    with col1:
        handle = st.text_input("X Handle", placeholder="@elonmusk", label_visibility="collapsed")
    with col2:
        generate = st.button("Generate 🔥")

    if generate and handle:
        handle = handle.strip().lstrip("@")
        if not re.match(r"^[A-Za-z0-9_]{1,15}$", handle):
            st.error("❌ Invalid handle! Use only letters, numbers, and underscores (max 15 chars).")
            return

        with st.spinner(f"🔍 Analyzing @{handle}'s timeline for crimes of the heart..."):
            profile = fetch_profile(handle)

        if profile is None:
            st.error("❌ Could not fetch profile. Check the handle and try again.")
            return

        score = calculate_score(profile)
        category = pick_category(profile)
        title = category["title"]
        theme = category["theme"]

        # Display results
        st.markdown("---")

        c1, c2, c3 = st.columns(3)
        c1.metric("Body Count", f"🔥 {score}")
        c2.metric("Category", title.split(" ")[0])
        c3.metric("Followers", f"{profile['followers']:,}")

        st.markdown(f"### {title}")

        # Generate & display image
        img = generate_image(handle, score, title, theme)

        buf = io.BytesIO()
        img.save(buf, format="PNG")
        buf.seek(0)

        st.image(img, use_container_width=True)

        st.download_button(
            label="📥 Download Your Body Count Card",
            data=buf,
            file_name=f"xbodycount_{handle}.png",
            mime="image/png",
        )

        st.markdown(
            f"<p style='text-align:center; margin-top:1rem;'>"
            f"<b>@{handle}</b> scored <b>{score}</b> — <em>{title}</em></p>",
            unsafe_allow_html=True,
        )

    st.markdown(
        '<p class="disclaimer">⚠️ This is for memes only — 100% fake and fun! '
        "No real data is used to calculate scores. Don't take it seriously. "
        "Share it, laugh, and move on. 💀</p>",
        unsafe_allow_html=True,
    )


if __name__ == "__main__":
    main()
