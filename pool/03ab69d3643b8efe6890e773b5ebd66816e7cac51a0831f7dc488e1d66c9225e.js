// Each line is one source slide. Fields after the prompt are successive board states.
const rows=String.raw`
cosine-1|余弦定理|已知三边，怎样求一个内角？／先改变夹角，观察对边怎样变化。|回想正弦定理。三边已知，却没有一组已知的边和对角。|能否把勾股定理推广到任意三角形？|把两边的夹角从锐角调到钝角，观察对边的变化。
cosine-2|知识导图|从余弦定理出发／先看边角数值，再看边角关系，最后用面积与分割线解决综合问题。／点击右侧节点进入相应章节。|边角互化，既要认清对边，也要认清夹角。|综合应用，先确定在哪个三角形中列式。
cosine-3|利用边角数值解三角形|第一部分／先核对三边和三个角的对应关系。|已知三边，怎样求角？|已知两边和一个角，夹角与非夹角有何区别？
cosine-4|认边与对角|观察 $△ABC$。按步骤保留部分条件，想想什么量可以直接求出。|先看三角形轮廓。|标出三个内角。|小写字母表示同名大写角的对边。|保留 $A,C,a$，已知一组对边角。|换成 $A,C,b$，可先求 $B$。|已知 $a,b,A$，注意可能有多解。|只剩 $a,b,c$，如何直接求角？
cosine-5|作高推导余弦定理|在 $△ABC$ 中，$BC=a,CA=b,AB=c$。／从 $A$ 向直线 $BC$ 作垂线，垂足为 $D$。怎样用 $a,c,B$ 表示 $b$？|作 $AD\perp BC$，正向取 $B$ 到 $C$。|有向投影 $x=c\cos B$，高 $h=c\sin B$。|$b^2=(a-x)^2+h^2$|$=a^2-2ac\cos B+c^2$，用到 $\sin^2B+\cos^2B=1$。|整式 $b^2=a^2+c^2-2ac\cos B$|分式 $\cos B=\frac{a^2+c^2-b^2}{2ac}$|分子减去对边的平方。另两边的平方和与分母可联想完全平方。|$\cos A=\frac{b^2+c^2-a^2}{2bc}$|$\cos C=\frac{a^2+b^2-c^2}{2ab}$
cosine-6|见三边，用余弦|$\cos A=\frac{b^2+c^2-a^2}{2bc}$／条件和目标放在一起数，共涉及哪些量？|$a,b,c,A$ 四量，知三列式求一。|三边求角，先检验 $\lvert b-c\rvert<a<b+c$。|两边与夹角求对边，取正平方根。|若给非夹角，方程可能有两个正根，须逐一验根。
cosine-7|选法小结|先留白，自己说出选择公式的依据。|先看目标，再数条件，最后检验所得解。
cosine-8|三边求角|$△ABC$ 中，$a=2\sqrt2,b=5,c=\sqrt{13}$，求角 $C$。|三边已知，减去对边 $c$ 的平方。|$\cos C=\frac{a^2+b^2-c^2}{2ab}$|$=\frac{8+25-13}{20\sqrt2}=\frac{\sqrt2}2$|$0<C<\pi$，故 $C=\frac\pi4=45°$。
cosine-9|先估再算|$△ABC$ 中，$a=2\sqrt2,b=6,c=2\sqrt5$，则 $C=$（　）。|选择题提速技巧。看到 $\sqrt2$，可以先试 A、D，但根号不能保证特殊角。|大边对大角。$c<b$，所以 $C$ 不能是钝角，排除 D。|正式作答须用余弦定理验算。|$\cos C=\frac{8+36-20}{24\sqrt2}=\frac{\sqrt2}2$|$C=\frac\pi4$，选 A。
cosine-10|非夹角求边|$△ABC$ 中，$B=120°$，$AC=\sqrt{19},AB=2$，求 $BC$。|先记 $b=\sqrt{19},c=2,BC=a$。|$b^2=a^2+c^2-2ac\cos B$|$19=a^2+4+2a$|$(a-3)(a+5)=0$|舍负根 $-5$，$3+2>\sqrt{19}$，故 $BC=3$。
cosine-11|夹角求边|$△ABC$ 中，$b=2\sqrt3,c=2\sqrt2$，$\cos A=\frac{\sqrt6}{12}$，求 $a$。|夹角 $A$ 对边为 $a$。|$a^2=b^2+c^2-2bc\cos A$|$=12+8-8\sqrt6\cdot\frac{\sqrt6}{12}=16$|由 $a>0$ 得 $a=4$。
cosine-12|两边求角的余弦|$△ABC$ 中，$\cos C=\frac23$，$AC=4,BC=3$，则 $\cos B=$（　）。|$a=3,b=4$，见两边用正弦试一试。|$\frac3{\sin A}=\frac4{\sin B}$，即 $4\sin A=3\sin B$。|三角化两角，$\sin A=\sin(B+C)$，$\sin C=\frac{\sqrt5}3$。|$4(2\sin B+\sqrt5\cos B)=9\sin B$|$\sin B=4\sqrt5\cos B>0$，故 $B$ 锐，$\tan B=4\sqrt5$。|画辅助直角三角形，邻边取 $1$，对边 $4\sqrt5$，斜边 $\sqrt{1+80}=9$。|$\cos B=\frac19$，选 A。
cosine-13|比例消元|$△ABC$ 中，$a=\sqrt6,b=2c,\cos A=-\frac14$，求 $c$。|涉及三边，写出整式形式。|$6=b^2+c^2+\frac12bc$|未知量有两个，用 $b=2c$ 消元。|$6=4c^2+c^2+c^2=6c^2$|$c>0$，故 $c=1$。
cosine-14|正弦比与边比|$△ABC$ 中，$\sin A:\sin B:\sin C=4:3:2$，求 $\cos B$。|由正弦定理，$a:b:c=4:3:2$。|规范解答设 $a=4k,b=3k,c=2k$，$k>0$。|$\cos B=\frac{16k^2+4k^2-9k^2}{16k^2}=\frac{11}{16}$|只求角时，相似不改角，可取 $k=1$。|辨析 $A:B:C=3:2:1$，角为 $90°,60°,30°$，边比 $2:\sqrt3:1$，并非角比。
cosine-15|利用边角关系解三角形|第二部分／没有具体边长，能否确定一个角？|识别齐次关系。边化角或角化边时，公共因子能否消掉？|看到三边平方，整理成两正一负。
cosine-16|齐次正弦式|$△ABC$ 中，／$\sin^2 A-\sin^2 B-\sin^2 C$／$=\sin B\sin C$，求 $A$。|角式齐次，乘 $(2R)^2$ 化边，$R$ 为外接圆半径。|$a^2-b^2-c^2=bc$|变成两正一负，$b^2+c^2-a^2=-bc$。|整式法，$2bc\cos A=-bc$。|分式法，直接同除 $2bc$，$\cos A=-\frac12$。|$A=120°=\frac{2\pi}3$。
cosine-17|边角同时齐次|$△ABC$ 中，／$\frac c{a+b+c}=\frac{\sin A+\sin C-\sin B}{\sin A}$，求角 $B$。|两边都齐次，优先角化边，凑边的平方。|$\frac c{a+b+c}=\frac{a+c-b}a$|分母正，$ac=(a+c)^2-b^2$。|$a^2+c^2-b^2=-ac$|同除 $2ac$，$\cos B=-\frac12$。|$B=120°=\frac{2\pi}3$。
cosine-18|判形不漏解|$△ABC$ 中，若 $\frac{a^2}{b^2}=\frac{a^2+c^2-b^2}{b^2+c^2-a^2}$，则该三角形是（　）。|原分母 $b^2+c^2-a^2\ne0$。|交叉相乘，$a^2(b^2+c^2-a^2)$／$=b^2(a^2+c^2-b^2)$。|左右同除 $2abc$，$a\cos A=b\cos B$。|正弦定理得 $\sin 2A=\sin 2B$。|$2\cos(A+B)\sin(A-B)=0$|$A=B$ 或 $A+B=90°$，即 $a=b$ 或 $C=90°$。|两支可重合，无须同时成立，选 D。
cosine-19|正余弦定理综合|第三部分／从定角、求面积到多三角形测距。|先看余弦的符号，防止互补角选错。|再看公共边、公共高和已知角，把多个三角形连起来。
cosine-20|先定符号|$△ABC$ 中，$b^2+c^2-a^2=-6$，／$b\sin C+c\sin B=4a\sin B\sin C$。／（1）求 $\cos A$。|代入 $a=2R\sin A$ 及同类两式。|$4R\sin B\sin C=8R\sin A\sin B\sin C$|约去正因子得 $\sin A=\frac12$，候选 $30°$ 或 $150°$。|第一式给出 $2bc\cos A=-6<0$。|故 $A=150°$，$\cos A=-\frac{\sqrt3}2$。
cosine-21|从作高到面积|从 $A$ 向直线 $BC$ 作垂线。怎样用两边与夹角表示面积？|作高 $AD\perp BC$。|标垂足 $D$，钝角时可在延长线上。|$S=\frac12 CB\cdot AD$|$AD=AC\sin C$，补角正弦相同。|$S=\frac12 CB\cdot AC\sin C$|$S=\frac12 ab\sin C$|同理 $S=\frac12 bc\sin A=\frac12 ac\sin B$。
cosine-22|已知夹角的正弦|$△ABC$ 中，$AB=7,AC=5$，$\sin A=\frac{3\sqrt3}{14}$，求面积。|先换小写，$c=7,b=5$。|$S=\frac12bc\sin A$|$=\frac12\cdot5\cdot7\cdot\frac{3\sqrt3}{14}$|$=\frac{15\sqrt3}4$，互补两角面积相同。
cosine-23|先判形再求面积|$△ABC$ 中，$a=2$，$a\cos A=b\cos B$，$a^2+b^2-ab=c^2$，求面积。|边式齐次，化角得 $\sin A\cos A=\sin B\cos B$。|$\sin 2A=\sin 2B$，故 $A=B$ 或 $C=90°$。|$\cos C=\frac{a^2+b^2-c^2}{2ab}=\frac12$|$C=60°$，$\sin C=\frac{\sqrt3}2$，排除直角支。|$A=B=60°$，故三边都是 $2$。|$S=\frac12\cdot2\cdot2\sin60°=\sqrt3$。
cosine-24|等面积求高|$△ABC$ 中，$\cos A=\frac13,b=2,c=3$，则 $BC$ 边上的高为（　）。|$a^2=b^2+c^2-2bc\cos A=9$，$a=3$。|$\sin A=\sqrt{1-\cos^2 A}=\frac{2\sqrt2}3$|$S=\frac12bc\sin A=2\sqrt2$|换底不换面积，$\frac12ah=2\sqrt2$。|$h=\frac{4\sqrt2}3$，选 B。
cosine-25|分割线与面积比|$D$ 在 $AB$ 上，$BD=2AD$，$\angle ACD=45°$，$\angle BCD=90°$。／（1）证明 $BC=\sqrt2 AC$。／（2）若 $AB=\sqrt5$，求 $BC$。|设 $AD=x,DB=2x$。|小三角形同高，$\frac{S_{ACD}}{S_{BCD}}=\frac12$。|$\frac{AC\cdot CD\sin45°}{BC\cdot CD\sin90°}=\frac12$|约去 $CD$，得 $BC=\sqrt2 AC$，证毕。|大三角形中 $\angle ACB=135°$。|$5=AC^2+BC^2+\sqrt2 AC\cdot BC$|$5=5AC^2$，得 $AC=1,BC=\sqrt2$。
cosine-26|隔河测距|河对岸的 $A,B$ 无法到达。在本岸测得 $CD=9\,\mathrm m$，四点共面。／$\angle ACB=75°$，$\angle BCD=45°$，／$\angle ADC=30°$，$\angle ADB=45°$。／求 $AB$ 的长度。|$\angle ACD=120°$，$\angle BDC=75°$。|$\angle CAD=30°$，$\angle CBD=60°$。|$AC=9$，$AD=\frac{9\sin120°}{\sin30°}=9\sqrt3$。|$BD=\frac{9\sin45°}{\sin60°}=3\sqrt6$|在 $△ADB$ 中用余弦定理。|$AB^2=243+54$／$-2\cdot9\sqrt3\cdot3\sqrt6\cos45°=135$|$AB=3\sqrt{15}\,\mathrm m$
cosine-27|三类问题回看|朝曦 AI 数学课堂／解三角形 · 第 3 课／学完余弦定理，你会怎样选择工具？|数值题先找夹角和对边。|关系题先辨齐次，再凑平方和差。|综合题关注符号、面积与公共边。
`.trim().split('\n').map(line=>{const [lessonId,...row]=line.split('|');return Object.assign(row,{lessonId})})
const sineRoute=rows[25].slice(2,4).concat(String.raw`$BC=\frac{9\sin75°}{\sin60°}$，$BD=3\sqrt6$。|设 $x=\angle DAB$，$\angle CAB=x+30°$。|$AB\sin(x+30°)=BC\sin75°$／$AB\sin x=BD\sin45°$|相除得 $\frac{\sin(x+30°)}{\sin x}=1+\frac{\sqrt3}2$。|展开得 $\cot x=2$，$\sin x=\frac1{\sqrt5}$。|$AB=\frac{BD\sin45°}{\sin x}=3\sqrt{15}\,\mathrm m$`.split('|'))
const choiceKeys={9:'A',12:'A',18:'D',24:'B'}
const options={
 9:String.raw`$\frac\pi4$|$\frac\pi3$|$\frac\pi6$|$\frac{3\pi}4$`,
 12:String.raw`$\frac19$|$\frac13$|$\frac12$|$\frac23$`,
 18:'等腰三角形|直角三角形|等腰直角三角形|等腰或直角三角形',
 24:String.raw`$\sqrt2$|$\frac{4\sqrt2}3$|$\frac{3\sqrt3}2$|$2$`
}
const sources={8:'2020 天津卷 T16',9:'2022 山西高一 3 月联考 T3',10:'2021 全国卷Ⅱ文科 T8',11:'2021 太原高一下期中 T17',12:'2020 新课标Ⅲ',13:'2022 天津卷 T16',14:'2021 山西实中高一 4 月 T3',16:'2020 全国卷Ⅱ理 T17',17:'2022 运城高一联考 T19（1）',18:'2021 实中月考 T10 · 选项修订',20:'精选题 · 第 1 问',22:'2022 成成月考 T4 改编',23:'2022 师院附中月考 T15',24:'2022 康杰中学高一 4 月 T6',25:'2022 师院附中高一 3 月 T21',26:'2021 太原高一下期中 T19'}
const extras={
 5:['向量证法 · 补充',String.raw`$\overrightarrow{AB}=\overrightarrow{CB}-\overrightarrow{CA}$。两边自乘，$c^2=a^2+b^2-2ab\cos C$。`],
 7:['新增 · 选法三卡','① 已有一组边和对应角，考虑正弦定理。／② 三边求角、两边及夹角求边，优先余弦定理。／③ 两边及非夹角，检查无解、一解或两解。'],
 12:['余弦校验',String.raw`$c^2=9+16-24\cdot\frac23=9$，$\cos B=\frac{9+9-16}{18}=\frac19$。`],
 27:['出口题 · 不计分','边长 $3,4,5$，求最大角。']
}