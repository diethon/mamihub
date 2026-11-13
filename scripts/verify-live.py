import urllib.request
import re

req = urllib.request.Request('https://app.mamihub.shop', headers={'User-Agent': 'Mozilla/5.0'})
html = urllib.request.urlopen(req).read().decode('utf-8')
matches = re.findall(r'src="(/assets/[^"]+)"', html)
print('Live scripts:', matches)
if matches:
    js_url = 'https://app.mamihub.shop' + matches[0]
    js_content = urllib.request.urlopen(js_url).read().decode('utf-8')
    print('Bundle URL:', js_url)
    print('Has Facebook official link:', 'https://www.facebook.com/mamihub.official' in js_content)
    print('Has TikTok official link:', 'https://www.tiktok.com/@mamihub.official' in js_content)
    print('Has Instagram in bundle:', 'Instagram' in js_content)
