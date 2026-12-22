#!/usr/bin/env python3
"""
Fetch latest prices, dividend yields, and historical per-share payouts by month
for major ETFs and stocks used in ASSET QUEST, writing to data/market_data.json.
"""

import json
import math
from datetime import datetime, timedelta, timezone
from pathlib import Path

import yfinance as yf

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "data" / "market_data.json"

# Target tickers with default metadata & fallback values
TICKERS = [
    {
        "ticker": "2564.T",
        "name": "2564 GXスーパーディビィデンド日本株",
        "cat": "高配当株・ETF",
        "nisa": "成長枠",
        "currency": "JPY",
        "default_months": "1,4,7,10",
        "fallback_price": 3573,
        "fallback_yield": 4.51,
        "fallback_schedule": {"1": 7, "4": 69, "7": 16, "10": 69},
    },
    {
        "ticker": "518A.T",
        "name": "518A NF日本株高配当キャッシュフロー50",
        "cat": "高配当株・ETF",
        "nisa": "成長枠",
        "currency": "JPY",
        "default_months": "2,5,8,11",
        "fallback_price": 2060,
        "fallback_yield": 2.62,
        "fallback_schedule": {"2": 22, "5": 5, "8": 5, "11": 22},
    },
    {
        "ticker": "1489.T",
        "name": "1489 NF日経高配当50",
        "cat": "高配当株・ETF",
        "nisa": "成長枠",
        "currency": "JPY",
        "default_months": "1,4,7,10",
        "fallback_price": 3504,
        "fallback_yield": 2.97,
        "fallback_schedule": {"1": 8, "4": 38, "7": 9, "10": 49},
    },
    {
        "ticker": "VYM",
        "name": "VYM (米国高配当ETF)",
        "cat": "高配当株・ETF",
        "nisa": "成長枠",
        "currency": "USD",
        "default_months": "3,6,9,12",
        "fallback_price": 158.55,
        "fallback_yield": 2.32,
        "fallback_schedule": {"3": 0.86, "6": 0.98, "9": 0.89, "12": 0.95},
    },
    {
        "ticker": "HDV",
        "name": "HDV (米国高配当ETF)",
        "cat": "高配当株・ETF",
        "nisa": "成長枠",
        "currency": "USD",
        "default_months": "3,6,9,12",
        "fallback_price": 124.0,
        "fallback_yield": 3.4,
        "fallback_schedule": {"3": 1.02, "6": 1.08, "9": 1.04, "12": 1.08},
    },
    {
        "ticker": "7203.T",
        "name": "トヨタ自動車 (7203)",
        "cat": "個別株・その他",
        "nisa": "成長枠",
        "currency": "JPY",
        "default_months": "6,12",
        "fallback_price": 3550,
        "fallback_yield": 2.82,
        "fallback_schedule": {"6": 50, "12": 50},
    },
    {
        "ticker": "8306.T",
        "name": "三菱UFJ (8306)",
        "cat": "個別株・その他",
        "nisa": "成長枠",
        "currency": "JPY",
        "default_months": "6,12",
        "fallback_price": 3032,
        "fallback_yield": 3.27,
        "fallback_schedule": {"6": 51, "12": 48},
    },
    {
        "ticker": "9432.T",
        "name": "NTT (9432)",
        "cat": "個別株・その他",
        "nisa": "成長枠",
        "currency": "JPY",
        "default_months": "6,12",
        "fallback_price": 179.4,
        "fallback_yield": 2.98,
        "fallback_schedule": {"6": 2.65, "12": 2.7},
    },
]


def load_existing():
    if OUT_PATH.exists():
        try:
            return json.loads(OUT_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"items": {}}


def fetch_usd_jpy(default_rate=150.0):
    try:
        hist = yf.Ticker("USDJPY=X").history(period="5d")
        if not hist.empty:
            val = float(hist["Close"].dropna().iloc[-1])
            if 80 < val < 250:
                return round(val, 2)
    except Exception:
        pass
    return default_rate


def fetch_ticker(spec, existing_item, usd_jpy):
    symbol = spec["ticker"]
    price = existing_item.get("price", spec["fallback_price"])
    yield_pct = existing_item.get("yieldPct", spec["fallback_yield"])
    schedule = existing_item.get("divSchedule", dict(spec["fallback_schedule"]))
    months = existing_item.get("divMonths", spec["default_months"])
    live_ok = False

    try:
        tk = yf.Ticker(symbol)
        hist = tk.history(period="5d")
        if not hist.empty:
            p = float(hist["Close"].dropna().iloc[-1])
            if math.isfinite(p) and p > 0:
                price = round(p, 2 if spec["currency"] == "USD" else 1)
                live_ok = True

        # Fetch last ~400 days of dividends to capture trailing 12M payouts & quarterly waves
        divs = tk.dividends
        if divs is not None and not divs.empty:
            cutoff = datetime.now(timezone.utc) - timedelta(days=380)
            recent = {}
            total_div = 0.0
            for dt_idx, val in divs.items():
                dt = dt_idx.to_pydatetime()
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                if dt >= cutoff and float(val) > 0:
                    # Japanese individual stocks pay dividends ~3 months after ex-dividend month (Mar->Jun, Sep->Dec)
                    month_num = dt.month
                    if spec["cat"] == "個別株・その他" and symbol.endswith(".T"):
                        month_num = ((month_num - 1 + 3) % 12) + 1
                    m_key = str(month_num)
                    recent[m_key] = round(recent.get(m_key, 0.0) + float(val), 2)
                    total_div += float(val)

            if recent and total_div > 0 and price > 0:
                calc_yield = round((total_div / price) * 100.0, 2)
                if 0.1 <= calc_yield <= 25.0:
                    yield_pct = calc_yield
                    schedule = recent
                    months = ",".join(str(m) for m in sorted(int(k) for k in recent.keys()))
    except Exception as exc:
        print(f"[WARN] Failed to fetch {symbol}: {exc}")

    # For USD tickers, also provide JPY-converted price & per-share payout for convenience
    price_jpy = round(price * usd_jpy, 1) if spec["currency"] == "USD" else price
    schedule_jpy = (
        {k: round(v * usd_jpy, 1) for k, v in schedule.items()}
        if spec["currency"] == "USD"
        else schedule
    )

    return {
        "ticker": symbol,
        "name": spec["name"],
        "cat": spec["cat"],
        "nisa": spec["nisa"],
        "currency": spec["currency"],
        "price": price,
        "priceJpy": price_jpy,
        "yieldPct": yield_pct,
        "divMonths": months,
        "divSchedule": schedule_jpy,
        "divScheduleRaw": schedule,
        "live": live_ok,
    }


def main():
    existing = load_existing()
    existing_items = existing.get("items", {})
    usd_jpy = fetch_usd_jpy(existing.get("usdJpy", 150.0))

    items = {}
    for spec in TICKERS:
        sym = spec["ticker"]
        items[sym] = fetch_ticker(spec, existing_items.get(sym, {}), usd_jpy)

    jst = timezone(timedelta(hours=9))
    now_jst = datetime.now(jst).strftime("%Y-%m-%d %H:%M JST")

    output = {
        "updatedAt": now_jst,
        "usdJpy": usd_jpy,
        "source": "yfinance (GitHub Actions)",
        "items": items,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {OUT_PATH} ({len(items)} tickers) at {now_jst}")


if __name__ == "__main__":
    main()
