# 使っている文字だけを抜き出してフォントを小さくする
import glob,re,base64,subprocess,os
src=''.join(open(f,encoding='utf8').read() for f in glob.glob('src/**/*.js',recursive=True)+['src/index.html','src/style.css'])
kana=''.join(chr(c) for c in list(range(0x3041,0x3097))+list(range(0x30a1,0x30ff)))+'ー、。！？「」・…〜×＋−％'
ascii_=''.join(chr(c) for c in range(32,127))
T=set(re.sub(r'[\x00-\x7f]','',src))|set(kana)|set(ascii_)
# 名前でよく使う漢字
T|=set('愛葵明朱亜杏衣伊一逸羽雨宇永英瑛栄恵絵桜央奥音乙花佳加夏香歌華雅海快楓学岳神希輝貴紀季菊吉京恭響極桐空久玖慶景桂圭結月剣健賢謙元源琴湖光幸康浩航紅虹心琥咲桜沙紗彩朔里理莉璃涼凛玲麗怜蓮蘭藍龍竜隆亮諒瑠流琉太大拓匠巧拳智知千晴春陽遥悠優勇裕祐佑雄友由結唯柚夢百萌桃茂元真麻舞雅正政昌征誠星晟聖清静静雪千泉奏颯壮宗蒼想総空宙翔昇章匠将彰潤純淳順准司史志士詩時次治滋慈実沢田中山川小林木村佐藤鈴高橋渡辺伊加斉井石原岡島野松本竹谷前後上下東西南北青黒白赤金銀犬猫鳥魚虎馬王子姫君様氏')
T=''.join(sorted(T)); out=''
for fam,ttf,w in [('Dela Gothic One','tools/ttf/DelaGothicOne-Regular.ttf',400),('M PLUS Rounded 1c','tools/ttf/MPLUSRounded1c-ExtraBold.ttf','800 900')]:
    o='/tmp/sub.woff2'; open('/tmp/t.txt','w').write(T); subprocess.run(['pyftsubset',ttf,'--text-file=/tmp/t.txt','--flavor=woff2','--layout-features=palt,kern,liga','--output-file='+o],check=True)
    b=open(o,'rb').read(); print(fam,len(b)//1024,'KB'); out+="@font-face{font-family:'%s';font-weight:%s;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2')}"%(fam,w,base64.b64encode(b).decode())
open('assets/fonts.css','w').write(out)
