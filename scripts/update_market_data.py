#!/usr/bin/env python3
"""
Fetch latest prices, NAVs (for Japanese mutual funds), dividend yields, and
historical per-share payouts mapped to ACTUAL PAYOUT MONTHS (配当入金月)
for 100+ popular Rakuten Securities / NISA ETFs, mutual funds, JP stocks & US stocks.
Writes output to data/market_data.json.
"""

import json
import math
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "data" / "market_data.json"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"

# -------------------------------------------------------------------------
# 1. POPULAR JAPANESE MUTUAL FUNDS (NAV per 10,000 units via Yahoo Finance JP)
# -------------------------------------------------------------------------
MUTUAL_FUNDS = [
    {"ticker": "0331418A", "name": "eMAXIS Slim 全世界株式（オール・カントリー）", "cat": "インデックス投信", "nisa": "つみたて枠", "yld": 0.0, "months": "", "fb": 36564, "kw": "おるかん オルカン emaxis slim 全世界 オールカントリー"},
    {"ticker": "03311187", "name": "eMAXIS Slim 米国株式（S&P500）", "cat": "インデックス投信", "nisa": "つみたて枠", "yld": 0.0, "months": "", "fb": 43584, "kw": "sp500 s&p500 emaxis slim 米国 べいこく"},
    {"ticker": "9I31223A", "name": "楽天・プラス・オールカントリー（楽天オルカン）", "cat": "インデックス投信", "nisa": "つみたて枠", "yld": 0.0, "months": "", "fb": 19392, "kw": "らくてん 楽天 おるかん オルカン 全世界"},
    {"ticker": "9I31123A", "name": "楽天・プラス・S&P500（楽天S&P500）", "cat": "インデックス投信", "nisa": "つみたて枠", "yld": 0.0, "months": "", "fb": 18841, "kw": "らくてん 楽天 sp500 s&p500 米国"},
    {"ticker": "9I312249", "name": "楽天・高配当株式・米国（楽天SCHD・四半期）", "cat": "高配当株・ETF", "nisa": "成長枠", "yld": 3.5, "months": "2,5,8,11", "fb": 13913, "kw": "らくてん 楽天 schd 高配当 米国 四半期"},
    {"ticker": "89311199", "name": "SBI・V・S&P500インデックス・ファンド", "cat": "インデックス投信", "nisa": "つみたて枠", "yld": 0.0, "months": "", "fb": 39861, "kw": "sbi sp500 s&p500 米国"},
    {"ticker": "89311216", "name": "SBI・V・全米株式インデックス・ファンド", "cat": "インデックス投信", "nisa": "つみたて枠", "yld": 0.0, "months": "", "fb": 24955, "kw": "sbi vti 全米 米国"},
    {"ticker": "89312216", "name": "SBI・V・米国高配当株式インデックス", "cat": "高配当株・ETF", "nisa": "成長枠", "yld": 2.9, "months": "", "fb": 25241, "kw": "sbi vym 米国 高配当"},
    {"ticker": "8931123C", "name": "SBI日本高配当株式（分配）ファンド", "cat": "高配当株・ETF", "nisa": "成長枠", "yld": 4.2, "months": "1,4,7,10", "fb": 17024, "kw": "sbi 日本 高配当 分配"},
    {"ticker": "04311181", "name": "iFreeNEXT FANG+インデックス", "cat": "インデックス投信", "nisa": "成長枠", "yld": 0.0, "months": "", "fb": 95602, "kw": "fang+ ふぁんぐ ファング ifree 米国 ハイテク"},
    {"ticker": "29313233", "name": "ニッセイ NASDAQ100インデックスファンド", "cat": "インデックス投信", "nisa": "成長枠", "yld": 0.0, "months": "", "fb": 26869, "kw": "なすだっく nasdaq100 ニッセイ 米国"},
    {"ticker": "29314233", "name": "ニッセイ SOX指数（米国半導体株）", "cat": "インデックス投信", "nisa": "成長枠", "yld": 0.0, "months": "", "fb": 39592, "kw": "sox 半導体 はんどうたい ニッセイ"},
    {"ticker": "03319172", "name": "eMAXIS Slim 先進国株式インデックス", "cat": "インデックス投信", "nisa": "つみたて枠", "yld": 0.0, "months": "", "fb": 44077, "kw": "emaxis 先進国 せんしんこく"},
    {"ticker": "03317172", "name": "eMAXIS Slim 国内株式（TOPIX）", "cat": "インデックス投信", "nisa": "つみたて枠", "yld": 0.0, "months": "", "fb": 31412, "kw": "emaxis topix とぴっくす 国内 日本"},
    {"ticker": "0331118B", "name": "日経平均高配当利回り株ファンド", "cat": "高配当株・ETF", "nisa": "成長枠", "yld": 3.8, "months": "6,12", "fb": 25682, "kw": "日経 にっけい 高配当 投信"},
]

# -------------------------------------------------------------------------
# 2. TSE ETFs, JAPANESE STOCKS & US ETFs / STOCKS (via Yahoo Finance v8 API)
# Tuple: (ticker, name, cat, nisa, currency, pay_offset, default_months, fb_price, fb_yield, keywords)
# -------------------------------------------------------------------------
MARKET_TICKERS = [
    # --- TSE Popular ETFs (16) ---
    ("2564.T", "2564 GXスーパーディビィデンド日本株", "高配当株・ETF", "成長枠", "JPY", 1, "2,5,8,11", 3573, 4.51, "2564 gx 高配当 etf 日本"),
    ("518A.T", "518A NF日本株高配当キャッシュフロー50", "高配当株・ETF", "成長枠", "JPY", 1, "3,6,9,12", 2060, 2.62, "518a nf 高配当 キャッシュフロー etf"),
    ("1489.T", "1489 NF日経高配当50", "高配当株・ETF", "成長枠", "JPY", 1, "2,5,8,11", 3504, 2.97, "1489 日経高配当50 nf etf"),
    ("2014.T", "2014 iShares 米国連続増配株ETF", "高配当株・ETF", "成長枠", "JPY", 1, "3,6,9,12", 290, 2.2, "2014 dgro 連続増配 米国 etf"),
    ("1478.T", "1478 iShares MSCIジャパン高配当利回り", "高配当株・ETF", "成長枠", "JPY", 1, "3,9", 4100, 2.8, "1478 ジャパン高配当 etf"),
    ("1577.T", "1577 NF日本株高配当70", "高配当株・ETF", "成長枠", "JPY", 1, "2,5,8,11", 43000, 3.0, "1577 高配当70 nf etf"),
    ("1698.T", "1698 上場インデックス日本高配当", "高配当株・ETF", "成長枠", "JPY", 1, "2,5,8,11", 3600, 3.2, "1698 日本高配当 etf"),
    ("2558.T", "2558 MAXIS米国株式（S&P500）ETF", "インデックス投信", "成長枠", "JPY", 1, "7,1", 28000, 1.0, "2558 sp500 s&p500 maxis etf"),
    ("2559.T", "2559 MAXIS全世界株式（オール・カントリー）ETF", "インデックス投信", "成長枠", "JPY", 1, "7,1", 24000, 1.3, "2559 おるかん オルカン maxis etf"),
    ("1655.T", "1655 iShares S&P500米国株ETF", "インデックス投信", "成長枠", "JPY", 1, "3,9", 680, 1.0, "1655 sp500 ishares etf"),
    ("2631.T", "2631 MAXISナスダック100 ETF", "インデックス投信", "成長枠", "JPY", 1, "7,1", 26000, 0.4, "2631 ナスダック nasdaq maxis etf"),
    ("2244.T", "2244 GX USテック・トップ20 ETF", "インデックス投信", "成長枠", "JPY", 1, "6,12", 2600, 0.3, "2244 テック20 gx 米国 etf"),
    ("2865.T", "2865 GX NASDAQ100カバードコール", "高配当株・ETF", "成長枠", "JPY", 0, "1,2,3,4,5,6,7,8,9,10,11,12", 1200, 10.0, "2865 qyld カバードコール 毎月分配"),
    ("1306.T", "1306 NF TOPIX連動型ETF", "インデックス投信", "成長枠", "JPY", 1, "8", 3000, 2.0, "1306 topix トピックス 日本株 etf"),
    ("1321.T", "1321 NF 日経225連動型ETF", "インデックス投信", "成長枠", "JPY", 1, "8", 42000, 1.5, "1321 日経225 日経平均 etf"),
    ("1476.T", "1476 iShares コア JリートETF", "高配当株・ETF", "成長枠", "JPY", 1, "3,6,9,12", 1800, 4.4, "1476 リート reit jreit 高配当"),

    # --- Top Japanese Individual Stocks (48) ---
    ("7203.T", "トヨタ自動車 (7203)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 3550, 2.82, "7203 トヨタ とよた toyota 自動車"),
    ("8306.T", "三菱UFJフィナンシャルG (8306)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 3032, 3.27, "8306 三菱ufj mufg 銀行 ぎんこう"),
    ("8316.T", "三井住友フィナンシャルG (8316)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 4000, 3.2, "8316 三井住友 smfg 銀行"),
    ("8411.T", "みずほフィナンシャルG (8411)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 4200, 3.1, "8411 みずほ 銀行"),
    ("9432.T", "NTT 日本電信電話 (9432)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 179.4, 2.98, "9432 ntt えぬてぃてぃ 通信"),
    ("9433.T", "KDDI (9433)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 2600, 3.1, "9433 kddi au 通信"),
    ("9434.T", "ソフトバンク (9434)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 215, 4.0, "9434 ソフトバンク sb 通信 高配当"),
    ("2914.T", "JT 日本たばこ産業 (2914)", "個別株・その他", "成長枠", "JPY", 3, "3,9", 4300, 4.5, "2914 jt たばこ 高配当"),
    ("8058.T", "三菱商事 (8058)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 2900, 3.5, "8058 三菱商事 商社 しょうしゃ"),
    ("8031.T", "三井物産 (8031)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 3200, 3.1, "8031 三井物産 商社"),
    ("8001.T", "伊藤忠商事 (8001)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 7800, 2.6, "8001 伊藤忠 商社"),
    ("8002.T", "丸紅 (8002)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 2500, 3.6, "8002 丸紅 まるべに 商社"),
    ("8053.T", "住友商事 (8053)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 3500, 3.7, "8053 住友商事 商社"),
    ("8766.T", "東京海上HD (8766)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 5600, 3.0, "8766 東京海上 保険"),
    ("8725.T", "MS&ADインシュアランスG (8725)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 3400, 4.1, "8725 msad 保険 高配当"),
    ("8591.T", "オリックス (8591)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 3400, 3.3, "8591 オリックス おりっくす リース"),
    ("8593.T", "三菱HCキャピタル (8593)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 1100, 3.8, "8593 三菱hc 連続増配 リース"),
    ("4502.T", "武田薬品工業 (4502)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 4300, 4.5, "4502 武田 たけだ 医薬 高配当"),
    ("4503.T", "アステラス製薬 (4503)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 1600, 4.5, "4503 アステラス 医薬 高配当"),
    ("1605.T", "INPEX (1605)", "個別株・その他", "成長枠", "JPY", 3, "3,9", 2200, 4.0, "1605 inpex 石油 エネルギー"),
    ("5020.T", "ENEOSホールディングス (5020)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 820, 3.2, "5020 eneos エネオス 石油"),
    ("5401.T", "日本製鉄 (5401)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 3200, 4.8, "5401 日本製鉄 鉄鋼 高配当"),
    ("5411.T", "JFEホールディングス (5411)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 1900, 5.0, "5411 jfe 鉄鋼 高配当"),
    ("7267.T", "本田技研工業 ホンダ (7267)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 1550, 4.2, "7267 ホンダ ほんだ 本田 自動車"),
    ("7272.T", "ヤマハ発動機 (7272)", "個別株・その他", "成長枠", "JPY", 3, "3,9", 1300, 3.8, "7272 ヤマハ バイク 高配当"),
    ("7751.T", "キヤノン (7751)", "個別株・その他", "成長枠", "JPY", 3, "3,9", 4900, 3.2, "7751 キヤノン キャノン canon"),
    ("5108.T", "ブリヂストン (5108)", "個別株・その他", "成長枠", "JPY", 3, "3,9", 5800, 3.6, "5108 ブリヂストン タイヤ"),
    ("1928.T", "積水ハウス (1928)", "個別株・その他", "成長枠", "JPY", 3, "4,10", 3600, 3.6, "1928 積水ハウス 住宅 高配当"),
    ("1925.T", "大和ハウス工業 (1925)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 4700, 3.1, "1925 大和ハウス 住宅"),
    ("1911.T", "住友林業 (1911)", "個別株・その他", "成長枠", "JPY", 3, "3,9", 5500, 2.7, "1911 住友林業 住宅"),
    ("3003.T", "ヒューリック (3003)", "個別株・その他", "成長枠", "JPY", 3, "3,9", 1450, 3.7, "3003 ヒューリック 不動産 優待"),
    ("9101.T", "日本郵船 (9101)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 5200, 4.8, "9101 日本郵船 海運 高配当"),
    ("9104.T", "商船三井 (9104)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 5400, 5.2, "9104 商船三井 海運 高配当"),
    ("9107.T", "川崎汽船 (9107)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 2200, 4.2, "9107 川崎汽船 海運"),
    ("6758.T", "ソニーグループ (6758)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 3400, 0.7, "6758 ソニー sony そにー"),
    ("6501.T", "日立製作所 (6501)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 4000, 1.1, "6501 日立 ひたち hitachi"),
    ("7011.T", "三菱重工業 (7011)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 2400, 1.0, "7011 三菱重工 防衛"),
    ("8035.T", "東京エレクトロン (8035)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 25000, 2.0, "8035 東エレク 半導体"),
    ("6857.T", "アドバンテスト (6857)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 9000, 0.5, "6857 アドバンテスト 半導体"),
    ("7974.T", "任天堂 (7974)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 9500, 2.0, "7974 任天堂 にんてんどう nintendo ゲーム"),
    ("9983.T", "ファーストリテイリング (9983)", "個別株・その他", "成長枠", "JPY", 3, "5,11", 50000, 0.8, "9983 ユニクロ ファーストリテイリング"),
    ("9984.T", "ソフトバンクグループ (9984)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 9500, 0.5, "9984 sbg ソフトバンクグループ"),
    ("4063.T", "信越化学工業 (4063)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 5200, 2.0, "4063 信越化学 半導体"),
    ("4452.T", "花王 (4452)", "個別株・その他", "成長枠", "JPY", 3, "3,9", 6400, 2.4, "4452 花王 かおう 連続増配"),
    ("8267.T", "イオン (8267)", "個別株・その他", "成長枠", "JPY", 3, "5,11", 3700, 1.1, "8267 イオン いおん 優待"),
    ("7182.T", "ゆうちょ銀行 (7182)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 1550, 3.6, "7182 ゆうちょ 銀行"),
    ("6178.T", "日本郵政 (6178)", "個別株・その他", "成長枠", "JPY", 3, "6,12", 1500, 3.4, "6178 日本郵政 ゆうせい"),
    ("4755.T", "楽天グループ (4755)", "個別株・その他", "成長枠", "JPY", 3, "3", 900, 0.0, "4755 楽天 らくてん rakuten"),

    # --- US Popular ETFs & Stocks (26) ---
    ("VYM", "VYM (米国高配当ETF)", "高配当株・ETF", "成長枠", "USD", 0, "3,6,9,12", 158.55, 2.32, "vym 米国 高配当 etf バンガード"),
    ("HDV", "HDV (米国高配当ETF)", "高配当株・ETF", "成長枠", "USD", 0, "3,6,9,12", 124.0, 3.4, "hdv 米国 高配当 etf"),
    ("SPYD", "SPYD (米国S&P500高配当ETF)", "高配当株・ETF", "成長枠", "USD", 0, "3,6,9,12", 45.0, 4.3, "spyd 米国 高配当 etf"),
    ("SCHD", "SCHD (米国配当成長ETF)", "高配当株・ETF", "成長枠", "USD", 0, "3,6,9,12", 28.5, 3.5, "schd 米国 高配当 増配 etf"),
    ("VIG", "VIG (米国連続増配ETF)", "高配当株・ETF", "成長枠", "USD", 0, "3,6,9,12", 200.0, 1.7, "vig 米国 増配 etf"),
    ("JEPI", "JEPI (米国毎月分配カバコETF)", "高配当株・ETF", "成長枠", "USD", 0, "1,2,3,4,5,6,7,8,9,10,11,12", 58.0, 7.2, "jepi 毎月分配 米国 高配当"),
    ("JEPQ", "JEPQ (米国NASDAQ毎月分配ETF)", "高配当株・ETF", "成長枠", "USD", 0, "1,2,3,4,5,6,7,8,9,10,11,12", 56.0, 9.2, "jepq 毎月分配 米国 nasdaq"),
    ("VOO", "VOO (バンガード S&P500 ETF)", "インデックス投信", "成長枠", "USD", 0, "3,6,9,12", 550.0, 1.2, "voo sp500 s&p500 米国 etf"),
    ("VTI", "VTI (バンガード 全米株式ETF)", "インデックス投信", "成長枠", "USD", 0, "3,6,9,12", 295.0, 1.3, "vti 全米 米国 etf"),
    ("VT", "VT (バンガード 全世界株式ETF)", "インデックス投信", "成長枠", "USD", 0, "3,6,9,12", 122.0, 1.9, "vt 全世界 おるかん etf"),
    ("QQQ", "QQQ (インベスコ NASDAQ100 ETF)", "インデックス投信", "成長枠", "USD", 0, "3,6,9,12", 520.0, 0.6, "qqq nasdaq ナスダック etf"),
    ("QQQM", "QQQM (低コスト NASDAQ100 ETF)", "インデックス投信", "成長枠", "USD", 0, "3,6,9,12", 215.0, 0.6, "qqqm nasdaq ナスダック etf"),
    ("AGG", "AGG (米国総合債券ETF)", "高配当株・ETF", "成長枠", "USD", 0, "1,2,3,4,5,6,7,8,9,10,11,12", 99.0, 3.7, "agg 債券 米国"),
    ("BND", "BND (バンガード米国債券ETF)", "高配当株・ETF", "成長枠", "USD", 0, "1,2,3,4,5,6,7,8,9,10,11,12", 73.0, 3.8, "bnd 債券 米国"),
    ("TLT", "TLT (米国超長期国債ETF)", "高配当株・ETF", "成長枠", "USD", 0, "1,2,3,4,5,6,7,8,9,10,11,12", 90.0, 4.1, "tlt 米国債 長期国債"),
    ("AAPL", "Apple アップル (AAPL)", "個別株・その他", "成長枠", "USD", 0, "2,5,8,11", 230.0, 0.45, "aapl apple アップル あっぷる"),
    ("MSFT", "Microsoft マイクロソフト (MSFT)", "個別株・その他", "成長枠", "USD", 0, "3,6,9,12", 430.0, 0.75, "msft microsoft マイクロソフト"),
    ("NVDA", "NVIDIA エヌビディア (NVDA)", "個別株・その他", "成長枠", "USD", 0, "3,6,9,12", 140.0, 0.03, "nvda nvidia エヌビディア 半導体"),
    ("AMZN", "Amazon アマゾン (AMZN)", "個別株・その他", "成長枠", "USD", 0, "", 220.0, 0.0, "amzn amazon アマゾン"),
    ("GOOGL", "Alphabet グーグル (GOOGL)", "個別株・その他", "成長枠", "USD", 0, "3,6,9,12", 190.0, 0.45, "googl google グーグル アルファベット"),
    ("META", "Meta メタ (META)", "個別株・その他", "成長枠", "USD", 0, "3,6,9,12", 610.0, 0.35, "meta facebook メタ"),
    ("TSLA", "Tesla テスラ (TSLA)", "個別株・その他", "成長枠", "USD", 0, "", 360.0, 0.0, "tsla tesla テスラ"),
    ("KO", "Coca-Cola コカ・コーラ (KO)", "個別株・その他", "成長枠", "USD", 0, "4,7,10,12", 63.0, 3.1, "ko cocacola コカコーラ 連続増配"),
    ("PG", "Procter & Gamble P&G (PG)", "個別株・その他", "成長枠", "USD", 0, "2,5,8,11", 170.0, 2.4, "pg p&g 連続増配"),
    ("JNJ", "Johnson & Johnson J&J (JNJ)", "個別株・その他", "成長枠", "USD", 0, "3,6,9,12", 150.0, 3.3, "jnj ジョンソン 連続増配"),
    ("ABBV", "AbbVie アッヴィ (ABBV)", "個別株・その他", "成長枠", "USD", 0, "2,5,8,11", 180.0, 3.6, "abbv アッヴィ 医薬 高配当"),
]


def http_get(url, timeout=10):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def load_existing():
    if OUT_PATH.exists():
        try:
            return json.loads(OUT_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"items": {}}


def fetch_usd_jpy(default_rate=161.0):
    try:
        raw = http_get("https://query1.finance.yahoo.com/v8/finance/chart/USDJPY=X?range=5d&interval=1d", timeout=8)
        data = json.loads(raw)
        val = float(data["chart"]["result"][0]["meta"]["regularMarketPrice"])
        if 80 < val < 250:
            return round(val, 2)
    except Exception:
        pass
    return default_rate


def fetch_mutual_fund(spec, existing_item):
    code = spec["ticker"]
    price = existing_item.get("priceJpy", spec["fb"])
    live_ok = False
    try:
        html = http_get(f"https://finance.yahoo.co.jp/quote/{code}", timeout=10)
        m = re.search(
            r'_CommonPriceBoard__priceBlock[^>]*>.*?<span class="_StyledNumber__value[^"]*">([0-9,]+)</span>',
            html,
            re.S,
        )
        if m:
            val = float(m.group(1).replace(",", ""))
            if math.isfinite(val) and val > 100:
                price = round(val, 1)
                live_ok = True
    except Exception as exc:
        print(f"[WARN] Mutual fund {code} failed: {exc}")

    return {
        "ticker": code,
        "name": spec["name"],
        "cat": spec["cat"],
        "nisa": spec["nisa"],
        "currency": "JPY",
        "priceUnit": 10000,  # Japanese mutual fund NAV is per 10,000 units
        "payMonthOffset": 0,
        "price": price,
        "priceJpy": price,
        "yieldPct": spec["yld"],
        "divMonths": spec["months"],
        "divSchedule": {},
        "divScheduleRaw": {},
        "keywords": spec["kw"],
        "live": live_ok,
    }


def fetch_market_ticker(spec, existing_item, usd_jpy):
    symbol, name, cat, nisa, currency, offset, def_months, fb_price, fb_yield, kw = spec
    price = existing_item.get("price", fb_price)
    yield_pct = existing_item.get("yieldPct", fb_yield)
    schedule = existing_item.get("divScheduleRaw", {})
    months = existing_item.get("divMonths", def_months)
    live_ok = False

    try:
        url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?range=1y&interval=1d&events=div"
        data = json.loads(http_get(url, timeout=10))
        res = data["chart"]["result"][0]
        meta_price = res["meta"].get("regularMarketPrice")
        if meta_price is not None and math.isfinite(float(meta_price)) and float(meta_price) > 0:
            price = round(float(meta_price), 2 if currency == "USD" else 1)
            live_ok = True

        divs = res.get("events", {}).get("dividends", {})
        if isinstance(divs, dict) and divs:
            recent = {}
            total_div = 0.0
            for item in divs.values():
                amt = float(item.get("amount", 0))
                ts = int(item.get("date", 0))
                if amt <= 0 or ts <= 0:
                    continue
                dt = datetime.fromtimestamp(ts, tz=timezone.utc)
                pay_month = ((dt.month - 1 + offset) % 12) + 1
                m_key = str(pay_month)
                recent[m_key] = round(recent.get(m_key, 0.0) + amt, 2)
                total_div += amt

            if recent and total_div > 0 and price > 0:
                calc_yield = round((total_div / price) * 100.0, 2)
                if 0.01 <= calc_yield <= 25.0:
                    yield_pct = calc_yield
                    # Only keep schedule if payout frequency matches expectations
                    if len(recent) <= 12:
                        schedule = recent
                        months = ",".join(str(m) for m in sorted(int(k) for k in recent.keys()))
    except Exception as exc:
        print(f"[WARN] Ticker {symbol} failed: {exc}")

    price_jpy = round(price * usd_jpy, 1) if currency == "USD" else price
    schedule_jpy = (
        {k: round(v * usd_jpy, 1) for k, v in schedule.items()}
        if currency == "USD"
        else schedule
    )

    return {
        "ticker": symbol,
        "name": name,
        "cat": cat,
        "nisa": nisa,
        "currency": currency,
        "priceUnit": 1,
        "payMonthOffset": offset,
        "price": price,
        "priceJpy": price_jpy,
        "yieldPct": yield_pct,
        "divMonths": months,
        "divSchedule": schedule_jpy,
        "divScheduleRaw": schedule,
        "keywords": kw,
        "live": live_ok,
    }


def main():
    existing = load_existing()
    existing_items = existing.get("items", {})
    usd_jpy = fetch_usd_jpy(existing.get("usdJpy", 161.0))

    items = {}
    with ThreadPoolExecutor(max_workers=10) as pool:
        futures = {}
        for fspec in MUTUAL_FUNDS:
            futures[pool.submit(fetch_mutual_fund, fspec, existing_items.get(fspec["ticker"], {}))] = fspec["ticker"]
        for mspec in MARKET_TICKERS:
            futures[pool.submit(fetch_market_ticker, mspec, existing_items.get(mspec[0], {}), usd_jpy)] = mspec[0]

        for fut in as_completed(futures):
            sym = futures[fut]
            try:
                items[sym] = fut.result()
            except Exception as exc:
                print(f"[ERR] {sym}: {exc}")

    # Preserve clean display order: Mutual Funds -> TSE ETFs -> JP Stocks -> US ETFs/Stocks
    ordered = {}
    for fspec in MUTUAL_FUNDS:
        if fspec["ticker"] in items:
            ordered[fspec["ticker"]] = items[fspec["ticker"]]
    for mspec in MARKET_TICKERS:
        if mspec[0] in items:
            ordered[mspec[0]] = items[mspec[0]]

    live_count = sum(1 for v in ordered.values() if v.get("live"))
    jst = timezone(timedelta(hours=9))
    now_jst = datetime.now(jst).strftime("%Y-%m-%d %H:%M JST")

    output = {
        "updatedAt": now_jst,
        "usdJpy": usd_jpy,
        "count": len(ordered),
        "liveCount": live_count,
        "payoutMonthMode": "actual-payment-month",
        "source": "Yahoo Finance (JP Funds + Global API)",
        "items": ordered,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {OUT_PATH}: {len(ordered)} total ({live_count} live) at {now_jst}, USD/JPY={usd_jpy}")


if __name__ == "__main__":
    main()
