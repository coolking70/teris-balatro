import os

replacements = [
    ("shopOwnedJokers", "shopOwnedEchoes"),
    ("renderOwnedJokers", "renderOwnedEchoes"),
    ("renderJokerSlots", "renderResonanceSlots"),
    ("sell-joker", "sell-echo"),
    ("sellJoker", "sellEcho"),
    ("buyJoker", "buyEcho"),
    ("getJokerSellPrice", "getEchoSellPrice"),
    ("maxJokerSlots", "maxResonanceSlots"),
    ("startingJokerSlots", "startingResonanceSlots"),
    ("startingJokers", "startingEchoes"),
    ("unlockedJokers", "unlockedEchoes"),
    ("jokerSlots", "resonanceSlots"),
    ("JOKER_DEFINITIONS", "ECHO_DEFINITIONS"),
    ("jokerId", "echoId"),
    ("jokers", "echoes"),
    ("joker", "echo"),
    ("Jokers", "Echoes"),
    ("Joker", "Echo"),
    ("JOKER", "ECHO"),
    ("小丑卡", "回响"),
    ("小丑牌", "回响"),
    ("卡槽", "共鸣槽"),
    ("卡牌", "回响"),
    ("小丑", "回响"),
    ("js/joker/index.js", "js/echo/index.js"),
    ("js/joker", "js/echo")
]

def check_file(path):
    with open(path, 'r', encoding='utf-8') as f:
        try:
            content = f.read()
            new_content = content
            for old, new in replacements:
                new_content = new_content.replace(old, new)
            if new_content != content:
                with open(path, 'w', encoding='utf-8') as fw:
                    fw.write(new_content)
                print(f"Updated {path}")
        except Exception as e:
            print(f"Error reading {path}: {e}")

for root, dirs, files in os.walk('/Users/coolking70/Documents/同步空间/teris-balatro/'):
    if '.git' in root or 'node_modules' in root:
        continue
    for file in files:
        if file.endswith(('.js', '.html', '.css', '.md')):
            path = os.path.join(root, file)
            if 'docs/design' in path: 
                continue # Skip docs/design directory
            check_file(path)
