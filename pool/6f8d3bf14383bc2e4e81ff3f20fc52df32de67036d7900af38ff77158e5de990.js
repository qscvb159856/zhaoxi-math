const rows=String.raw`
sine-1|寒假 · 高一数学|正弦定理／如何从能测量的边和角，算出够不到的距离？|先研究解三角形，再进入立体几何。|本讲沿着“作高、列比、筛解、转化”展开。
sine-2|课程地图|从平面到空间，寒假九讲学什么？|第1、2讲　正弦定理、余弦定理。|第3、4讲　多面体、旋转体。|第5、6讲　点线面的位置关系、异面直线所成角。|第7至9讲　空间平行与垂直、平行证明、垂直证明。
sine-3|隔海测距|两灯塔相距AB=20。测得两塔到船的视线与基线的夹角，怎样求船与塔的距离？|拖动船S，记录两个底角A、B。|卫星定位也能这样建模。两地面站和卫星构成三角形。|先求S=180°-A-B，再比较边与对角的正弦。|AS=\frac{20\sin B}{\sin S}，BS=\frac{20\sin A}{\sin S}。
sine-4|空间想象 · 棱上动点|正方体棱长2，P在棱上，PB+PC_1=\lambda。判断各项。#\lambda=2有1点#\lambda=4有4点#\lambda=4\sqrt2有2点#有6点时\lambda\in(2\sqrt2,4)，且反之|先看两焦点的距离BC_1=2\sqrt2。|距离和不小于焦距，故A错。等号只在B、C_1两点取得。|增大距离和，得到以B、C_1为焦点的椭球。|观察右侧面与伸向左侧面的棱。下一页逐段计数。
sine-5|空间想象 · 分段计数|保持PB+PC_1=\lambda。顶点处来自多条棱的交点只算一次。|右面4条棱上，距离和从2\sqrt2增至4。|从焦点出发，沿AB、C_1D_1增至2+2\sqrt3。|故2\sqrt2<\lambda<4时有6点。到4时右面合并为2点，合计4点。|另两横棱CD、A_1B_1从4增至4\sqrt2。|左面每棱先减后增，最小值m=\sqrt{16+8\sqrt2}。|取P在AD上，AP=t。距离和为\sqrt{4+t^2}+\sqrt{8+(2-t)^2}，绕AD展开，折线拉直时取得最小值m。|在(4,m)、m、(m,2+2\sqrt3)分别有4、8、12点。|在2+2\sqrt3有8点，再往上为6点吗？检查横棱数。|在(2+2\sqrt3,4\sqrt2)内，另两横棱和左面四棱各有1点，合计6点。到4\sqrt2只剩2顶点，故D错，选B、C。
sine-6|空间想象 · 装入容器|棱长1米的正方体容器能装入哪些物体？忽略壁厚，单位为米。#球，直径0.99#正四面体，棱长1.4#圆柱，直径0.01，高1.8#圆柱，直径1.2，高0.01|球的直径小于1，可以居中放入。|取相间的4个顶点，距离均为\sqrt2。按\frac{1.4}{\sqrt2}缩小即可。|细柱轴长1.8>\sqrt3，超过体对角线，任何方向都不行。|薄柱轴沿体对角线，每轴占宽1.2\sqrt{\frac23}+\frac{0.01}{\sqrt3}<1。|选A、B、D。转动视角，观察中心正六边形截面。
sine-7|解三角形 · 学习路线|寒假学知识，春季练题型、做拓展。|先掌握正弦定理、余弦定理。|联系平面向量，处理多三角形问题。|再研究面积与周长、最值问题。
sine-8|立体几何 · 学习路线|由识图到证明，再到计算。|多面体、旋转体，点线面位置关系。|异面直线夹角，平行与垂直证明。|春季拓展距离、角度和压轴小题。
sine-9|课堂约定|准备好笔记本和演算纸。|上课交手机。|认真记笔记。|每天测公式。|有错写作业。
sine-10|第1讲 · 正弦定理|在\triangle ABC中，内角A,B,C所对边分别记为a,b,c。|直接应用　给出边角数值，求边、求角或判断解数。|间接应用　给出边角关系，求值或判断形状。
sine-11|直接应用 · 六个元素|三条边、三个角。已知其中三个，就一定能确定三角形吗？|回顾全等条件，三边、两边夹角、两角夹边、两角及一对边。|只知三角，大小不定。两边及一边的对角也可能有两解。|知道三项求其余三项，关键在于建立边角关系。|直角三角形中有\sin、\cos、\tan。一般三角形怎样转成直角三角形？
sine-12|作高推导|从A向直线BC作垂线，垂足为D。如何用两种方法表示高h？|AD=h=c\sin B=b\sin C。垂足在延长线上时用补角正弦。|交叉整理，\frac b{\sin B}=\frac c{\sin C}。|再从B作高，同理得到\frac a{\sin A}=\frac c{\sin C}。|正弦定理　\frac a{\sin A}=\frac b{\sin B}=\frac c{\sin C}。|两角两边，知三求一。两角及一对边求边，两边及一对角求角。
sine-13|求边 · 直接代入|2020山大附中4月T2／a=2\sqrt3，B=45°，A=60°，求b。|见两边用正弦（连问带给）。／已知a，求b，要用哪两个角的正弦？|列出\frac a{\sin A}=\frac b{\sin B}，需\sin A、\sin B。|\sin A=\frac{\sqrt3}2，\sin B=\frac{\sqrt2}2。|\frac{2\sqrt3}{\frac{\sqrt3}2}=\frac b{\frac{\sqrt2}2}，得b=2\sqrt2。
sine-14|求边 · 补角度|2022山西实中3月T4／a=8，B=60°，C=75°，求b。|看边不看角。由a,b选\frac a{\sin A}=\frac b{\sin B}。|用内角和补齐A=180°-60°-75°=45°。|\sin A=\frac{\sqrt2}2，\sin B=\frac{\sqrt3}2。|b=\frac{8\sin B}{\sin A}=4\sqrt6。
sine-15|求边 · 余弦条件|2022山大附中3月T15／b=3，\cos A=\frac35，\cos B=\frac5{13}，求c。|见两边用正弦，\frac b{\sin B}=\frac c{\sin C}。内角正弦为正。|用勾股数，\sin A=\frac45，\sin B=\frac{12}{13}。|两角互补，正同余反。由A+B+C=\pi得／\sin A=\sin(\pi-A)=\sin(B+C)，\cos A=-\cos(B+C)。|同理／\sin C=\sin(A+B)，\cos C=-\cos(A+B)。|\sin C=\sin A\cos B+\cos A\sin B=\frac{56}{65}。|c=\frac{3\sin C}{\sin B}=\frac{14}5。
sine-16|求边 · 判断符号|2022太原市期中T10／\sin A=\frac35，B=\frac\pi3，b=\sqrt3，求c。|看边选角，需\sin B、\sin C。先判断\cos A符号。|若A为钝角，则\pi-A>B且\pi-A为锐角，故\sin A>\sin B，矛盾。|所以\cos A=\frac45，\sin B=\frac{\sqrt3}2。|\sin C=\sin(A+B)=\frac{3+4\sqrt3}{10}。|c=\frac{b\sin C}{\sin B}=\frac{3+4\sqrt3}5。
sine-17|求边 · 综合变形|2022怀仁一中4月T14／a=\sqrt2，A=30°，\sin B+\cos B=\sqrt2，求b。|法一　平方得2\sin B\cos B=1，故\cos B>0。|齐次化，\frac{\tan^2 B+2\tan B+1}{\tan^2 B+1}=2，得\tan B=1。|法二　特殊值\frac{\sqrt2}2+\frac{\sqrt2}2=\sqrt2。平方后可证\sin B=\cos B。|法三　辅助角，\sqrt2\sin(B+\frac\pi4)=\sqrt2，故B=\frac\pi4。|b=\frac{a\sin B}{\sin A}=2。
sine-18|求角 · 两边及一边对角|从正弦值倒推角时，为什么需要验根？|先求正弦。若0<\sin B<1，有锐角和它的补角两个候选。|用两角之和严格小于\pi筛选已知角和候选角的组合。|还可用大边对大角。正弦为1时只有直角，超过1则无解。
sine-19|求角 · 内角和|2022太原五中期中T5／a=2，b=\sqrt2，A=\frac\pi4，求B。|\frac a{\sin A}=\frac b{\sin B}。|\sin B=\frac{b\sin A}a=\frac12。|B=\frac\pi6或\frac{5\pi}6。正弦定理求角度，必验根。|\frac\pi4+\frac{5\pi}6>\pi，故B=\frac\pi6。
sine-20|求角 · 比例设参|2019太原五中阶段练习T1／2c=\sqrt6 b，C=60°，求B。#45°#45°或135°#30°#30°或150°|遇比设参，令2c=\sqrt6 b=t>0。|c=\frac t2，b=\frac t{\sqrt6}，故\sin B=\frac{b\sin C}c=\frac{\sqrt2}2。|B=45°或135°。内角和排除135°。|也可用大边对大角，b<c，故B<C。选A。
sine-21|求角 · 大边对大角|2022师院附中5月T4／a=4，b=3，\sin A=\frac23，求B。|\sin B=\frac{b\sin A}a=\frac12。|B=\frac\pi6或\frac{5\pi}6。|a>b，所以A>B。若B为钝角，就会有两个钝角。|A约为41.81°或138.19°，两种情况均只保留B=30°。
sine-22|求角 · 检查两支|2025山西太原期中／a=1，b=\sqrt2，A=30°，求B。#15°#135°#45°#45°或135°|\sin B=\frac{b\sin A}a=\frac{\sqrt2}2。|B=45°或135°，都满足B>A。|30°+45°=75°，30°+135°=165°，都小于180°。|两支均成立，选D。一定要验根。
sine-23|解数 · 圆与射线|已知B、a=BC及b=AC。固定底边，顶点A可能在哪儿？|以C为圆心，b为半径画圆。只数射线BA上异于B的交点。|锐角时，h=a\sin B。若b<h无解，b=h相切一解。|h<b<a有两解，b\ge a有一解。经过B的根不算。|若B为直角或钝角，必须b>a才有一解，否则无解。
sine-24|解数 · 判断命题|2022山西联考T12节选／c=\sqrt2，判断以下说法。#B=\frac\pi4，1<b<\sqrt2时有两解#\frac\pi2<B<\pi，b>\sqrt2时无解|这里固定的是BA=c，改以A为圆心，寻找C。|第一项，h=c\sin B=1。|h<b<c，确有两个正交点。|第二项，钝角对边b>c，恰有一解。仅A正确。
sine-25|解数 · 参数在邻边|2020山西实中3月T13／a=x，b=2，B=60°。若有两解，求x的范围。|对边b=2固定，邻边a=x和高h=x\sin60°一起变。|读b轴，两解时金线在两点之间，即h<b<a。|\frac{\sqrt3 x}2<2<x，联立两个不等式。|x=2时圆过B，舍去起点，只有一解。|x=\frac{4\sqrt3}3时相切，只有一解。|两解范围　2<x<\frac{4\sqrt3}3。
sine-26|解数 · 参数在对边|2022晋城一中3月T6／B=\frac\pi3，a=2，b=x>0。若只有一解，求x范围。#x\ge2#x=\sqrt3#\sqrt3<x<2#x\ge2或x=\sqrt3|高h=2\sin B=\sqrt3。|相切时x=\sqrt3，有一解。|穿过起点或包住起点时x\ge2，也有一解。|合并得x=\sqrt3或x\ge2，选D。
sine-27|直接应用 · 复盘|拖动半径或改变已知角，比较直线交点和有效交点。|求边看边选角，求角先求正弦再验根。|判断解数先分锐角和非锐角，再比较高与邻边。|代数检验，BA=a\cos B\pm\sqrt{b^2-a^2\sin^2B}。只取不同正根。
sine-28|间接应用|只有边角关系，没有具体长度，怎样用正弦定理？|观察各项中边的次数。|能否引入公共比例，把同类量放到一起？
sine-29|完善定理 · 外接圆|在外接圆上拖动A。固定弦BC，观察圆周角与弦的关系。|作直径BD，直角三角形中BC=BD\sin D。|同弦所对圆周角相等或互补，故\sin D=\sin A。|公共比\frac a{\sin A}=\frac b{\sin B}=\frac c{\sin C}=2R。|边化角，a=2R\sin A。同理b=2R\sin B，c=2R\sin C。|角化边，\sin A=\frac a{2R}，\sin B=\frac b{2R}，\sin C=\frac c{2R}。|于是a:b:c=\sin A:\sin B:\sin C。
sine-30|间接求角 · 锐角限制|2019实中周考（三）T3／锐角三角形中，2a\sin B=\sqrt3 b，求A。#\frac\pi3#\frac\pi4#\frac\pi6#\frac\pi{12}|把\sin B化成\frac b{2R}。|2a\cdot\frac b{2R}=\sqrt3 b，约去b>0。|\sin A=\frac a{2R}=\frac{\sqrt3}2。|锐角条件排除\frac{2\pi}3，故A=\frac\pi3，选A。
sine-31|齐次转化|怎样决定边化角还是角化边？|边为齐次边化角，角为齐次角化边。|边的次数相同，可消去公共因子2R的同次幂。|正弦次数相同，可用\sin A=\frac a{2R}。余弦不能直接替换为边比。|不同次时保留2R，先分组、提公因式。
sine-32|间接求角 · 一题两法|2019太原五中阶段练习T1／2c=\sqrt6 b，C=60°，求B。#45°#45°或135°#30°#30°或150°|这次不设参。边一次齐次，直接边化角。|2\sin C=\sqrt6\sin B。|\sin B=\frac{\sqrt2}2，且b<c，所以B<C。|B=45°，选A。与直接法的结果一致。
sine-33|间接求值 · 和角公式|2022怀仁一中3月T20(1)／\frac{\cos C}{\cos B}=\frac{3a-c}b，求\sin B。|原式要求\cos B\ne0。交叉相乘，b\cos C+c\cos B=3a\cos B。|边化角，\sin B\cos C+\sin C\cos B=3\sin A\cos B。|\sin(B+C)=\sin A>0，故\cos B=\frac13。|\sin B=\sqrt{1-\frac19}=\frac{2\sqrt2}3。
sine-34|间接求角 · 逆用和角|2022实中3月T20／锐角三角形中，2b\cos A=c\cos A+a\cos C，求A。|边化角，2\sin B\cos A=\sin C\cos A+\sin A\cos C。|右侧为\sin(A+C)=\sin B。|约去\sin B>0，得\cos A=\frac12。|A=\frac\pi3。
sine-35|间接求角 · 向量垂直|2021太原期中T23／锐角三角形中，\vec m=(\sqrt3\sin B,\cos C-2)，\vec n=(c,b)，且\vec m\perp\vec n，求C。|数量积为零，\sqrt3 c\sin B+b(\cos C-2)=0。|由c\sin B=b\sin C，得\sqrt3\sin C+\cos C=2。|辅助角合并，2\sin(C+\frac\pi6)=2。|C+\frac\pi6=\frac\pi2，故C=\frac\pi3。
sine-36|判断三角形形状|哪些条件能确定等腰、等边或直角？|按边看，a=b等价于A=B。三边相等则等边。|按角分锐角、直角、钝角。边和角两种分类可以交叉，如等腰直角。|遇乘积为零，分支讨论。随意约去未知因子可能丢解。
sine-37|判形 · 倍角关系|2021十二中期中T5／b=2a\cos C，判断形状。#等腰三角形#等边三角形#锐角三角形#钝角三角形|\sin B=2\sin A\cos C。|又\sin B=\sin(A+C)=\sin A\cos C+\cos A\sin C。|相减得\sin(A-C)=0。|-\pi<A-C<\pi，故A=C，选A。
sine-38|判形 · 保留因子|2021山大附月考T11／c-a\cos B=(2a-b)\cos A，判断形状。#直角三角形#等腰三角形#等腰或直角三角形#钝角三角形|由\sin C=\sin(A+B)，得c=a\cos B+b\cos A。|代入，b\cos A=(2a-b)\cos A。|所以(a-b)\cos A=0，不可直接约去余弦。|a=b或A=\frac\pi2，选C。
sine-39|判形 · 正切之比|2022五中月考T6／\frac{\tan A}{\tan B}=\frac{a^2}{b^2}，判断形状。#等腰三角形#直角三角形#等腰或直角三角形#等腰直角三角形|正切有定义，\cos A\cos B\ne0。右侧化为\frac{\sin^2 A}{\sin^2 B}。|交叉相乘并约去正弦，\sin B\cos B=\sin A\cos A。|\sin2A=\sin2B，故2\cos(A+B)\sin(A-B)=0。|A=B或A+B=\frac\pi2，即等腰或C为直角，选C。
sine-40|判形 · 分组提因式|2022山西联考T7／\sin^2 A+c\sin A=\sin A\sin B+b\sin C，判断形状。#钝角三角形#直角三角形#等腰三角形#锐角三角形|由正弦定理，b\sin C=c\sin B。|移项，\sin A(\sin A-\sin B)+c(\sin A-\sin B)=0。|(\sin A+c)(\sin A-\sin B)=0，第一个因式为正。|\sin A=\sin B，故a=b，选C。
sine-41|判形 · 分式条件|2024山西怀仁一中3月月考／\frac{b-c\cos A}{a-c\cos B}=\frac{\sin B}{\sin A}，判断形状。#等腰三角形#直角三角形#等腰直角三角形#等边三角形|由和角公式和正弦定理，b=c\cos A+a\cos C。|同理a=c\cos B+b\cos C。原分母b\cos C\ne0。|\frac{a\cos C}{b\cos C}=\frac ba，故a^2=b^2。|a=b且C不是直角，选A。
sine-42|归纳板书|从题目条件出发，怎样选择工具？|数值题　见两边用正弦，看边不看角。|求角题　一定验根，内角和、大边对大角。|关系题　边为齐次边化角，角为齐次角化边。|两角互补，正同余反。|判形题　检查限制，分解因式，先查分母再约分。
sine-43|下课前 · 回想|不用看笔记，你能写出正弦定理并解释每一项吗？|\frac a{\sin A}=\frac b{\sin B}=\frac c{\sin C}=2R。|再举一个有两解的例子，说明两个角为什么都能保留。|例如a=1，b=\sqrt2，A=30°，则B=45°或135°。谢谢大家！
`.trim().split('\n').map(line=>{const [lessonId,...row]=line.split('|');return Object.assign(row,{lessonId})})



