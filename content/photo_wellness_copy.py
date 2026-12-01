"""Localized reference text and controls for the adult BMI and ABO calculators."""

_KSSO = 'https://doi.org/10.7570/jomes23031'
_CDC = 'https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html'
_DEURENBERG = ('Deurenberg, Weststrate & Seidell (1991)', 'https://pubmed.ncbi.nlm.nih.gov/2043597/')
_ABO_SOURCES = (
    ('WHO · Safe Blood Transfusion, §4.2', 'https://cdn.who.int/media/docs/default-source/blood-transfusion-safety/guidelines-and-principles-for-safe-blood-transfusion-practice-module-3-.pdf?download=true#page=37'),
    ('NCBI Bookshelf · The ABO blood group', 'https://www.ncbi.nlm.nih.gov/books/NBK2267/'),
)

_BMI = {
    'ko': dict(
        title='성인 BMI·체지방률 계산기 | AgeCalc',
        h1='성인 BMI·체지방률 계산기',
        description='키와 체중으로 성인 BMI를 계산하고 대한비만학회 구간을 확인하세요. 만 나이와 성별을 입력하면 연구식으로 체지방률도 추정합니다.',
        intro='키와 체중을 입력하면 BMI와 대한비만학회 성인 참고 구간을 볼 수 있어요. 만 나이와 성별은 체지방률 추정에만 사용합니다.',
        form_heading='키와 체중 입력',
        form_hint='만 20세 이상 성인용입니다. 체지방률도 추정하려면 만 나이와 연구식에 쓰인 성별을 입력하세요.',
        height='키 (cm)', weight='체중 (kg)', age='만 나이 (선택)', sex='연구식의 성별 (선택)',
        female='여성', male='남성',
        result_heading='성인 BMI 계산 결과',
        reference='korea',
        categories=('저체중', '정상 체중 범위', '비만 전 단계', '1단계 비만', '2단계 비만', '3단계 비만'),
        reference_label='대한비만학회 성인 참고 구간이며, 반올림 전 BMI로 구분합니다.',
        fat_result='추정 체지방률',
        fat_optional='만 나이와 성별을 모두 입력하면 연구식 적용 범위에서 체지방률도 추정할 수 있습니다.',
        fat_outside='연구식 적용 범위(만 20~83세, BMI 13.9~40.9)를 벗어나 체지방률 추정값을 표시하지 않습니다.',
        error='키, 체중과 만 나이를 확인해 주세요.',
        notes=(
            ('키 175cm, 체중 70kg이면 BMI가 얼마인가요?', (
                '175cm를 1.75m로 바꾸고 체중 70kg을 1.75의 제곱으로 나누면 BMI는 약 22.86kg/m²입니다. 키를 센티미터로 입력해도 계산기는 미터로 환산합니다. 예를 들어 같은 키에서 체중이 77kg이면 BMI는 약 25.14kg/m²입니다. 두 숫자는 체중이 키에 비해 어느 정도인지 보여주고, 같은 BMI라도 체성분은 사람마다 다를 수 있습니다.',
            )),
            ('한국 성인 BMI 구간은 어떻게 나뉘나요?', (
                '대한비만학회 성인 기준에서는 BMI 18.5 미만을 저체중, 18.5 이상 23 미만을 정상 체중 범위, 23 이상 25 미만을 비만 전 단계로 분류합니다. 25 이상 30 미만은 1단계, 30 이상 35 미만은 2단계, 35 이상은 3단계 비만입니다. 화면의 BMI는 소수 둘째 자리까지 표시하지만 구간은 반올림하기 전 수치로 결정하므로 경계에서 표기와 구간이 다르게 보일 수 있습니다.',
                'BMI는 키와 체중을 이용한 선별 지표입니다. 근육량이 많거나 나이에 따라 근육량이 줄어든 경우 해석에 주의가 필요합니다. 임신 중에는 체중에 여러 생리적 변화가 반영됩니다. 어린이와 청소년은 연령·성별에 맞는 성장 기준이 필요합니다. 개인의 건강은 BMI와 함께 허리둘레, 건강 이력 등 다른 정보를 함께 살펴야 합니다.',
            )),
            ('체지방률은 어떻게 추정하나요?', (
                'Deurenberg 연구의 성인 회귀식은 1.20×BMI + 0.23×만 나이 − 10.8×성별 값 − 5.4입니다. 원 연구에서는 여성에 0, 남성에 1을 대입했습니다. 예를 들어 BMI 약 22.86인 만 30세 남성의 추정치는 약 18.1%입니다. 이 계산기는 만 20~83세이고 BMI가 원 연구 표본 범위인 13.9~40.9일 때만 추정치를 표시합니다.',
                '원 논문에서 추정의 표준오차는 체지방률 4.1%p였으며, 비만 참가자에서는 다소 높게 추정되는 경향이 있었습니다. 표준오차는 개인의 오차가 항상 그 범위에 든다는 뜻이 아닙니다. 체지방률은 사람에 따라 차이가 크므로 숫자 하나로 체성분 검사나 건강 평가를 대신할 수 없습니다.',
            )),
        ),
        sources=(('대한비만학회 2022 비만 진료지침 · 비만 진단', _KSSO), _DEURENBERG),
    ),
    'en': dict(
        title='Adult BMI and Body Fat Calculator | AgeCalc',
        h1='Adult BMI and body fat calculator',
        description='Calculate adult BMI from your height and weight. Add age and sex to estimate body fat percentage with the Deurenberg equation.',
        intro='Enter your height and weight to see your BMI and its adult reference category. You can also estimate body fat percentage.',
        form_heading='Enter height and weight',
        form_hint='For adults ages 20 and older. Age and sex are optional and used only for the body fat estimate.',
        height='Height (cm)', weight='Weight (kg)', age='Age (optional)', sex='Sex used in the study (optional)',
        female='Female', male='Male',
        result_heading='Adult BMI result',
        categories=('Underweight', 'Healthy weight range', 'Overweight', 'Obesity range'),
        reference_label='CDC adult reference categories use your BMI before rounding.',
        fat_result='Estimated body fat',
        fat_optional='Enter both age and sex to estimate body fat when the equation applies.',
        fat_outside='The estimate is available for ages 20–83 and BMI 13.9–40.9.',
        error='Check your height, weight and age.',
        notes=(
            ('What is the BMI for 175 cm and 70 kg?', (
                'Convert 175 cm to 1.75 m and divide 70 kg by 1.75 squared. The result is about 22.86 kg/m².',
            )),
            ('How do I read the BMI category?', (
                'The CDC adult reference ranges are below 18.5, 18.5 to under 25, 25 to under 30, and 30 or above. Other countries and clinical guidelines may use different thresholds. BMI is a screening measure. It cannot distinguish body fat from muscle, and children, teens and pregnant people need different assessment methods.',
            )),
            ('How is body fat percentage estimated?', (
                'The Deurenberg adult equation is 1.20 × BMI + 0.23 × age − 10.8 × sex − 5.4, with female coded as 0 and male as 1 in the study. This tool restricts the estimate to ages 20–83 and the study sample’s BMI range of 13.9–40.9.',
                'The study reported a standard error of estimate of 4.1 percentage points and a tendency to overestimate body fat among participants with obesity. Individual results may differ from body composition measurements.',
            )),
        ),
        sources=(('CDC adult BMI categories', _CDC), _DEURENBERG),
    ),
    'ja': dict(
        title='成人のBMI・体脂肪率計算ツール | AgeCalc',
        h1='成人のBMI・体脂肪率計算',
        description='身長と体重から成人のBMIを計算します。年齢と性別を追加すると、Deurenberg式で体脂肪率を推定できます。',
        intro='身長と体重を入力すると、BMIと成人向けの参考区分を確認できます。体脂肪率の推定もできます。',
        form_heading='身長と体重を入力',
        form_hint='20歳以上が対象です。体脂肪率も推定する場合は、満年齢と研究式で使う性別を入力してください。',
        height='身長（cm）', weight='体重（kg）', age='満年齢（任意）', sex='研究式で使う性別（任意）',
        female='女性', male='男性',
        result_heading='成人のBMI計算結果',
        categories=('低体重', '標準体重の範囲', '過体重', '肥満の範囲'),
        reference_label='米国CDCの成人向け参考区分です。四捨五入前のBMIで判定します。',
        fat_result='推定体脂肪率',
        fat_optional='年齢と性別の両方を入力すると、式の適用範囲内で体脂肪率を推定できます。',
        fat_outside='体脂肪率は20〜83歳、BMI 13.9〜40.9の範囲で推定できます。',
        error='身長、体重、年齢を確認してください。',
        notes=(
            ('身長175cm、体重70kgのBMIは？', (
                '175cmを1.75mに換算し、70kgを1.75の2乗で割ると、BMIは約22.86kg/m²になります。',
            )),
            ('BMIの区分の見方は？', (
                '米国CDCの成人向け区分は18.5未満、18.5以上25未満、25以上30未満、30以上です。日本などの診療基準では別の境界値が使われることがあります。BMIは体重の目安で、筋肉と脂肪を区別できません。子ども、10代、妊娠中の方には別の評価が必要です。',
            )),
            ('体脂肪率はどう推定しますか？', (
                'Deurenbergの成人向け回帰式は、1.20×BMI＋0.23×年齢−10.8×性別の値−5.4です。研究では女性を0、男性を1としました。このツールでは20〜83歳で、BMIが研究対象者の範囲内（13.9〜40.9）の場合に表示します。',
                '論文の推定標準誤差は4.1ポイントで、肥満の参加者ではやや高めに推定される傾向がありました。個人の推定値は体組成の測定値と異なる場合があります。',
            )),
        ),
        sources=(('米国CDCの成人BMI区分', _CDC), _DEURENBERG),
    ),
    'es': dict(
        title='Calculadora de IMC y grasa corporal para adultos | AgeCalc',
        h1='Calculadora de IMC y grasa corporal para adultos',
        description='Calcula el IMC a partir de tu altura y tu peso. Añade la edad y el sexo para estimar el porcentaje de grasa corporal con la ecuación de Deurenberg.',
        intro='Introduce tu altura y tu peso para ver tu IMC y su categoría de referencia. También puedes estimar tu porcentaje de grasa corporal.',
        form_heading='Introduce la altura y el peso',
        form_hint='Para personas de 20 años o más. La edad y el sexo solo se usan para estimar la grasa corporal.',
        height='Altura (cm)', weight='Peso (kg)', age='Edad (opcional)', sex='Sexo utilizado en el estudio (opcional)',
        female='Femenino', male='Masculino',
        result_heading='Resultado del IMC para adultos',
        categories=('Bajo peso', 'Intervalo de peso saludable', 'Sobrepeso', 'Intervalo de obesidad'),
        reference_label='Referencia de los CDC para adultos. La categoría se obtiene antes de redondear el IMC.',
        fat_result='Grasa corporal estimada',
        fat_optional='Introduce la edad y el sexo para obtener una estimación cuando se pueda aplicar la fórmula.',
        fat_outside='La estimación se muestra entre los 20 y los 83 años y con un IMC de 13,9 a 40,9.',
        error='Comprueba la altura, el peso y la edad.',
        notes=(
            ('¿Cuál es el IMC con 175 cm y 70 kg?', (
                'Convierte 175 cm a 1,75 m y divide 70 kg entre 1,75 al cuadrado. El resultado es de unos 22,86 kg/m².',
            )),
            ('¿Cómo se interpreta la categoría de IMC?', (
                'Los intervalos de referencia de los CDC son menos de 18,5, de 18,5 a menos de 25, de 25 a menos de 30, y 30 o más. Las guías locales pueden usar otros límites. El IMC es un indicador de detección y no distingue entre grasa y músculo. Durante el embarazo y en la infancia y la adolescencia se requieren otros métodos de evaluación.',
            )),
            ('¿Cómo se estima la grasa corporal?', (
                'La fórmula de Deurenberg para adultos es 1,20 × IMC + 0,23 × edad − 10,8 × sexo − 5,4. En el estudio, el sexo femenino se codificó como 0 y el masculino como 1. La estimación se limita a edades de 20 a 83 años y al intervalo de IMC de 13,9 a 40,9 de la muestra del estudio.',
                'El error estándar de estimación fue de 4,1 puntos porcentuales. La fórmula tendía a sobreestimar la grasa corporal en participantes con obesidad. La estimación individual puede diferir de una medición de composición corporal.',
            )),
        ),
        sources=(('Categorías de IMC para adultos de los CDC', _CDC), _DEURENBERG),
    ),
    'pt-BR': dict(
        title='Calculadora de IMC e gordura corporal para adultos | AgeCalc',
        h1='Calculadora de IMC e gordura corporal para adultos',
        description='Calcule o IMC a partir da altura e do peso. Informe a idade e o sexo para estimar o percentual de gordura corporal pela fórmula de Deurenberg.',
        intro='Informe a altura e o peso para ver o IMC e sua faixa de referência. Você também pode estimar o percentual de gordura corporal.',
        form_heading='Informe a altura e o peso',
        form_hint='Para pessoas a partir de 20 anos. A idade e o sexo são usados apenas para estimar a gordura corporal.',
        height='Altura (cm)', weight='Peso (kg)', age='Idade (opcional)', sex='Sexo usado no estudo (opcional)',
        female='Feminino', male='Masculino',
        result_heading='Resultado do IMC para adultos',
        categories=('Baixo peso', 'Faixa de peso saudável', 'Sobrepeso', 'Faixa de obesidade'),
        reference_label='Referência do CDC dos EUA para adultos. A faixa usa o IMC antes do arredondamento.',
        fat_result='Gordura corporal estimada',
        fat_optional='Informe a idade e o sexo para obter uma estimativa quando a fórmula for aplicável.',
        fat_outside='A estimativa é exibida para idades de 20 a 83 anos e IMC de 13,9 a 40,9.',
        error='Confira os valores de altura, peso e idade.',
        notes=(
            ('Qual é o IMC para 175 cm e 70 kg?', (
                'Converta 175 cm para 1,75 m e divida 70 kg por 1,75 ao quadrado. O resultado é cerca de 22,86 kg/m².',
            )),
            ('Como interpretar a faixa de IMC?', (
                'As faixas de referência do CDC são abaixo de 18,5, de 18,5 a menos de 25, de 25 a menos de 30 e a partir de 30. Diretrizes locais podem usar outros limites. O IMC é uma medida de triagem e não distingue gordura de músculo. A avaliação de crianças, adolescentes e gestantes segue outros critérios.',
            )),
            ('Como a gordura corporal é estimada?', (
                'A fórmula de Deurenberg para adultos é 1,20 × IMC + 0,23 × idade − 10,8 × sexo − 5,4. No estudo, o sexo feminino recebeu o valor 0 e o masculino, 1. A ferramenta limita a estimativa à idade de 20 a 83 anos e ao IMC observado na amostra do estudo, de 13,9 a 40,9.',
                'O erro padrão da estimativa no estudo foi de 4,1 pontos percentuais. A fórmula tendia a superestimar a gordura corporal em participantes com obesidade. A estimativa individual pode diferir de uma medição da composição corporal.',
            )),
        ),
        sources=(('Faixas de IMC para adultos do CDC dos EUA', _CDC), _DEURENBERG),
    ),
    'zh-CN': dict(
        title='成人 BMI 与体脂率计算器 | AgeCalc',
        h1='成人 BMI 与体脂率计算器',
        description='输入身高与体重计算成人体重指数（BMI）。填写年龄和性别后，可用 Deurenberg 公式估算体脂率。',
        intro='输入身高和体重，查看 BMI 及成人参考分类。还可以根据研究公式估算体脂率。',
        form_heading='输入身高与体重',
        form_hint='适用于 20 岁及以上的成人。若要估算体脂率，请同时填写周岁年龄和研究公式所用的性别。',
        height='身高（厘米）', weight='体重（千克）', age='周岁年龄（选填）', sex='研究公式所用的性别（选填）',
        female='女性', male='男性',
        result_heading='成人 BMI 计算结果',
        categories=('体重过低', '健康体重范围', '超重', '肥胖范围'),
        reference_label='参考美国 CDC 成人分类，按四舍五入前的 BMI 归类。',
        fat_result='估算体脂率',
        fat_optional='同时填写年龄和性别后，可在公式适用范围内估算体脂率。',
        fat_outside='体脂率估算适用于 20 至 83 岁且 BMI 为 13.9 至 40.9 的人群。',
        error='请核对身高、体重和年龄。',
        notes=(
            ('身高 175 厘米、体重 70 千克，BMI 是多少？', (
                '将 175 厘米换算成 1.75 米，再用 70 千克除以 1.75 的平方，得到约 22.86 千克/平方米。',
            )),
            ('如何理解 BMI 分类？', (
                '美国 CDC 的成人参考区间为低于 18.5、18.5 至低于 25、25 至低于 30，以及 30 或以上。中国等地的诊疗指南可能采用其他界值。BMI 可用于初步筛查，但无法区分肌肉与脂肪。儿童、青少年及孕期人群需要采用相应的评估标准。',
            )),
            ('体脂率是如何估算的？', (
                'Deurenberg 成人回归公式为 1.20 × BMI + 0.23 × 年龄 − 10.8 × 性别值 − 5.4。原研究中的女性取 0，男性取 1。本工具只在年龄为 20 至 83 岁，且 BMI 位于原研究样本范围 13.9 至 40.9 时显示估算值。',
                '原研究报告的估算标准误为 4.1 个百分点，并发现公式对肥胖参与者的体脂率有轻微高估。个人的估算值可能与体成分测量结果不同。',
            )),
        ),
        sources=(('美国 CDC 成人 BMI 分类', _CDC), _DEURENBERG),
    ),
}

_ABO = {
    'ko': dict(
        title='아기 혈액형 확률 계산기 | AgeCalc',
        h1='아기 혈액형 확률 계산기',
        description='부모의 ABO 혈액형을 선택해 아기에게 가능한 혈액형을 알아보고, 부모의 유전자형을 아는 경우 조합별 확률을 확인하세요.',
        intro='부모의 혈액형을 선택하면 아기에게 가능한 ABO 혈액형을 확인할 수 있어요. 두 유전자형이 정해지면 각 혈액형의 확률도 보여줍니다.',
        form_heading='부모 혈액형 선택',
        form_hint='A형은 AA 또는 AO, B형은 BB 또는 BO일 수 있어요. 유전자형을 모르면 그대로 두세요. AB형과 O형은 표준 모형에서 각각 AB, OO입니다.',
        parents=('부모 1의 혈액형', '부모 2의 혈액형'),
        parent_genotypes=('부모 1의 유전자형 (선택)', '부모 2의 유전자형 (선택)'),
        unknown='모름',
        result_heading='가능한 아기 혈액형',
        unresolved='표시된 혈액형은 가능한 결과입니다. 두 유전자형이 정해지면 조합에 따른 확률을 볼 수 있습니다.',
        combination='부모 유전자형',
        probabilities='이 부모 조합의 출생 1회당 확률',
        blood_type='아기 혈액형',
        probability='확률',
        error='두 부모의 혈액형과 유전자형 선택을 확인해 주세요.',
        notes=(
            ('A형 부모와 B형 부모 사이에는 어떤 혈액형이 가능한가요?', (
                '표준 ABO 모형에서 A형 부모는 AA나 AO, B형 부모는 BB나 BO일 수 있습니다. 어떤 유전자형인지 모르면 A형, B형, AB형, O형이 모두 가능한 결과에 포함됩니다. 가능한 혈액형이 네 가지라는 사실만으로 각각의 확률이 25%가 되지는 않아요. 예를 들어 부모가 AA와 BB라면 아기는 어느 쪽에서도 O를 받을 수 없고, 한쪽에서 A, 다른 쪽에서 B를 받아 AB형만 가능합니다.',
            )),
            ('부모 유전자형을 알면 확률은 어떻게 계산하나요?', (
                '아기는 두 부모에게서 ABO 대립유전자를 하나씩 받습니다. AO와 BO를 예로 들면 한쪽에서 A 또는 O, 다른 쪽에서 B 또는 O를 받으면서 AB·AO·BO·OO의 네 조합이 같은 확률로 생깁니다. 따라서 A형, B형, AB형, O형이 각 25%입니다. 반면 AO와 AO라면 AA·AO·OA·OO 중 처음 세 조합이 모두 A형이므로 A형 75%, O형 25%입니다.',
                '이 비율은 한 번의 출생에 대한 모형의 확률입니다. 예를 들어 O형일 확률이 25%라고 해서 자녀 네 명 가운데 정확히 한 명이 O형이라는 뜻은 아닙니다. 첫째의 혈액형을 알더라도 같은 유전자형 조합을 전제로 한 다음 출생의 계산 방식은 같습니다.',
            )),
            ('실제 검사 결과와 다를 수 있나요?', (
                '이 도구는 A·B·O의 표준 유전만 다룹니다. Rh 양성·음성은 별도의 혈액형 체계입니다. 드문 ABO 변이와 봄베이 표현형 같은 상황은 표준 조합표로 설명하기 어렵습니다. 아이의 혈액형은 검사로 확인해야 하며, 이 계산 결과만으로 가족 관계나 수혈 적합성을 판단할 수 없습니다.',
                '혈액형을 알고 있어도 A형이 AA인지 AO인지, B형이 BB인지 BO인지까지 알 수 없는 경우가 있습니다. 아는 유전자형만 선택하고 나머지는 모름으로 두면, 입력한 정보와 표준 모형에서 가능한 혈액형의 범위를 확인할 수 있습니다.',
            )),
        ),
    ),
    'en': dict(
        title='Baby Blood Type Probability Calculator | AgeCalc',
        h1='Baby blood type probability calculator',
        description='See which ABO blood types are possible for a baby and calculate probabilities when both parental genotypes are known.',
        intro='Choose each parent’s ABO blood type to see which types are possible for a baby. Get probabilities when both genotypes are determined.',
        form_heading='Choose the parents’ blood types',
        form_hint='Type A can be AA or AO, and type B can be BB or BO. Leave the genotype unknown if you are unsure. In the standard model, AB is AB and O is OO.',
        parents=('Parent 1 blood type', 'Parent 2 blood type'),
        parent_genotypes=('Parent 1 genotype (optional)', 'Parent 2 genotype (optional)'),
        unknown='Unknown',
        result_heading='Possible baby blood types',
        unresolved='These are the possible types. Probabilities are shown when both parental genotypes are determined.',
        combination='Parental genotypes',
        probabilities='Probability per birth for this combination',
        blood_type='Baby blood type',
        probability='Probability',
        error='Check both parents’ blood types and genotypes.',
        notes=(
            ('What can a type A parent and a type B parent have?', (
                'Type A may mean AA or AO, and type B may mean BB or BO. With only the blood types, A, B, AB and O are all possible across those genotype combinations. A parent with AA and a parent with BB, for example, can pass on only A and B respectively, so their baby would be type AB in this model.',
            )),
            ('How are the probabilities worked out?', (
                'A child inherits one ABO allele from each parent. AO and BO can pass on A or O and B or O, giving four equally likely combinations. Those produce A, B, AB and O at 25% each. This is a probability for each birth and does not predict how many children in a family will have a particular type.',
            )),
            ('What does the model cover?', (
                'It covers standard ABO inheritance. Rh positive or negative belongs to a separate blood group system, and rare variants such as the Bombay phenotype can change the result. Blood typing confirms a child’s actual blood type. These calculations cannot establish parentage or transfusion compatibility.',
            )),
        ),
    ),
    'ja': dict(
        title='赤ちゃんの血液型確率計算ツール | AgeCalc',
        h1='赤ちゃんの血液型確率計算',
        description='両親のABO血液型から赤ちゃんにあり得る血液型を確認し、遺伝子型が分かる場合は各血液型の確率を計算します。',
        intro='両親のABO血液型を選ぶと、赤ちゃんにあり得る血液型が分かります。両方の遺伝子型が決まれば確率も表示します。',
        form_heading='両親の血液型を選択',
        form_hint='A型はAAまたはAO、B型はBBまたはBOです。遺伝子型が分からない場合は「不明」を選んでください。標準モデルではAB型はAB、O型はOOです。',
        parents=('親1の血液型', '親2の血液型'),
        parent_genotypes=('親1の遺伝子型（任意）', '親2の遺伝子型（任意）'),
        unknown='不明',
        result_heading='赤ちゃんにあり得る血液型',
        unresolved='表示した血液型は起こり得る結果です。両方の遺伝子型が決まると確率を表示します。',
        combination='両親の遺伝子型',
        probabilities='この組み合わせでの出生1回あたりの確率',
        blood_type='赤ちゃんの血液型',
        probability='確率',
        error='両親の血液型と遺伝子型を確認してください。',
        notes=(
            ('A型とB型の両親から生まれる赤ちゃんの血液型は？', (
                'A型はAAまたはAO、B型はBBまたはBOです。血液型だけが分かっているときは、A型・B型・AB型・O型のすべてが候補です。例えばAAとBBの組み合わせなら、一方からA、もう一方からBを受け取るので、標準モデルではAB型になります。',
            )),
            ('確率はどのように計算しますか？', (
                '子どもは両親からABOの対立遺伝子を1つずつ受け継ぎます。AOとBOなら、AとO、BとOの組み合わせは4通りが同じ確率で生じます。A型・B型・AB型・O型は各25%です。これは出生1回ごとの確率です。',
            )),
            ('どこまで分かりますか？', (
                '標準的なABO血液型の遺伝を扱います。Rh陽性・陰性は別の血液型の仕組みです。ボンベイ型などのまれな例は対象外です。実際の血液型は検査で確認し、親子関係や輸血の適合性はこの結果だけでは判断できません。',
            )),
        ),
    ),
    'es': dict(
        title='Calculadora del grupo sanguíneo del bebé | AgeCalc',
        h1='Calculadora del grupo sanguíneo del bebé',
        description='Consulta los grupos sanguíneos ABO posibles para un bebé y calcula su probabilidad cuando se conocen los genotipos de ambos progenitores.',
        intro='Selecciona el grupo ABO de cada progenitor para ver los grupos posibles del bebé. Si ambos genotipos están determinados, verás también las probabilidades.',
        form_heading='Selecciona los grupos de los progenitores',
        form_hint='El grupo A puede ser AA o AO, y el B, BB o BO. Si no sabes el genotipo, déjalo como desconocido. En el modelo estándar, AB es AB y O es OO.',
        parents=('Grupo del progenitor 1', 'Grupo del progenitor 2'),
        parent_genotypes=('Genotipo del progenitor 1 (opcional)', 'Genotipo del progenitor 2 (opcional)'),
        unknown='Desconocido',
        result_heading='Grupos sanguíneos posibles del bebé',
        unresolved='Estos son los grupos posibles. Las probabilidades aparecen cuando se determinan ambos genotipos.',
        combination='Genotipos de los progenitores',
        probabilities='Probabilidad por nacimiento para esta combinación',
        blood_type='Grupo del bebé',
        probability='Probabilidad',
        error='Comprueba los grupos sanguíneos y los genotipos de ambos progenitores.',
        notes=(
            ('¿Qué grupos son posibles con progenitores de grupos A y B?', (
                'El grupo A puede corresponder a AA o AO, y el B, a BB o BO. Si solo se conocen los grupos, A, B, AB y O son posibles. Con los genotipos AA y BB, por ejemplo, se hereda una A de un progenitor y una B del otro, por lo que el grupo sería AB en este modelo.',
            )),
            ('¿Cómo se calculan las probabilidades?', (
                'El bebé hereda un alelo ABO de cada progenitor. El cruce AO con BO produce cuatro combinaciones igual de probables: A, B, AB y O, cada una con el 25 %. El porcentaje corresponde a cada nacimiento.',
            )),
            ('¿Qué abarca el modelo?', (
                'El cálculo abarca la herencia ABO estándar. El factor Rh pertenece a otro sistema sanguíneo y existen variantes raras, como el fenotipo Bombay. El grupo real se confirma mediante un análisis. Este cálculo no determina parentesco ni compatibilidad para transfusiones.',
            )),
        ),
    ),
    'pt-BR': dict(
        title='Calculadora de tipo sanguíneo do bebê | AgeCalc',
        h1='Calculadora de tipo sanguíneo do bebê',
        description='Veja os tipos sanguíneos ABO possíveis para o bebê e as probabilidades quando os dois genótipos parentais são conhecidos.',
        intro='Selecione o tipo ABO de cada genitor para ver os tipos possíveis para o bebê. As probabilidades aparecem quando os dois genótipos estão definidos.',
        form_heading='Selecione os tipos sanguíneos dos genitores',
        form_hint='O tipo A pode ser AA ou AO, e o B pode ser BB ou BO. Se não souber o genótipo, deixe como desconhecido. No modelo padrão, AB é AB e O é OO.',
        parents=('Tipo sanguíneo do genitor 1', 'Tipo sanguíneo do genitor 2'),
        parent_genotypes=('Genótipo do genitor 1 (opcional)', 'Genótipo do genitor 2 (opcional)'),
        unknown='Desconhecido',
        result_heading='Tipos sanguíneos possíveis para o bebê',
        unresolved='Estes são os tipos possíveis. As probabilidades aparecem quando os dois genótipos estão definidos.',
        combination='Genótipos dos genitores',
        probabilities='Probabilidade por nascimento para esta combinação',
        blood_type='Tipo sanguíneo do bebê',
        probability='Probabilidade',
        error='Confira os tipos sanguíneos e os genótipos dos dois genitores.',
        notes=(
            ('Quais são os tipos possíveis quando os genitores são A e B?', (
                'O tipo A pode corresponder a AA ou AO, e o B, a BB ou BO. Quando só se conhecem os tipos sanguíneos, A, B, AB e O são possíveis. Por exemplo, se os genótipos forem AA e BB, o bebê receberá A de um genitor e B do outro e será do tipo AB neste modelo.',
            )),
            ('Como as probabilidades são calculadas?', (
                'O bebê herda um alelo ABO de cada genitor. O cruzamento AO com BO tem quatro combinações igualmente prováveis e dá 25% para cada tipo: A, B, AB e O. Essa é a probabilidade para cada nascimento.',
            )),
            ('O que o modelo abrange?', (
                'O cálculo considera a herança ABO padrão. O fator Rh pertence a outro sistema sanguíneo, e variantes raras, como o fenótipo Bombaim, ficam fora desse modelo. O tipo sanguíneo real é confirmado por exame. O cálculo não estabelece parentesco nem compatibilidade para transfusões.',
            )),
        ),
    ),
    'zh-CN': dict(
        title='宝宝血型概率计算器 | AgeCalc',
        h1='宝宝血型概率计算器',
        description='根据父母的 ABO 血型查看宝宝可能的血型。确定双方的基因型后，还可查看各血型的概率。',
        intro='选择父母双方的 ABO 血型，即可查看宝宝可能的血型。双方的基因型确定后，还会显示各血型的概率。',
        form_heading='选择父母的血型',
        form_hint='A 型可能是 AA 或 AO，B 型可能是 BB 或 BO。如果不清楚基因型，可保留为未知。标准模型中，AB 型为 AB，O 型为 OO。',
        parents=('家长 1 的血型', '家长 2 的血型'),
        parent_genotypes=('家长 1 的基因型（选填）', '家长 2 的基因型（选填）'),
        unknown='未知',
        result_heading='宝宝可能的血型',
        unresolved='以上是可能的血型。双方的基因型确定后，才会显示各血型的概率。',
        combination='父母基因型',
        probabilities='此组合下每次出生的血型概率',
        blood_type='宝宝血型',
        probability='概率',
        error='请核对父母双方的血型和基因型。',
        notes=(
            ('父母分别是 A 型和 B 型，宝宝可能是什么血型？', (
                'A 型的基因型可能是 AA 或 AO，B 型可能是 BB 或 BO。只知道双方的血型时，A、B、AB 和 O 型都有可能。如果双方的基因型是 AA 和 BB，孩子会从一方继承 A，从另一方继承 B，在标准模型中为 AB 型。',
            )),
            ('血型概率是如何计算的？', (
                '孩子从父母双方各继承一个 ABO 等位基因。如果双方的基因型是 AO 和 BO，就有四种等可能的组合，A、B、AB 和 O 型的概率各为 25%。这里的概率针对每一次出生。',
            )),
            ('这个模型适用于哪些情况？', (
                '本工具采用标准 ABO 遗传模型。Rh 阳性或阴性属于另一血型系统，本工具也未纳入孟买型等罕见情况。宝宝的实际血型应通过血型检测确认，计算结果不能用于确定亲缘关系或输血相容性。',
            )),
        ),
    ),
}

_SHARED = {
    'ko': ('선택', '계산하기', '계산하려면 JavaScript를 켜 주세요.', '계산 기준과 참고 자료', '입력값은 브라우저에서만 계산되며 서버로 전송되지 않습니다.'),
    'en': ('Select', 'Calculate', 'Enable JavaScript to calculate.', 'Calculation references', 'Your entries are used in your browser and are not sent to the server.'),
    'ja': ('選択してください', '計算する', '計算するにはJavaScriptを有効にしてください。', '計算基準と参考資料', '入力値はブラウザー内で処理され、サーバーには送信されません。'),
    'es': ('Selecciona una opción', 'Calcular', 'Activa JavaScript para calcular.', 'Referencias del cálculo', 'Los datos se procesan en tu navegador y no se envían al servidor.'),
    'pt-BR': ('Selecione uma opção', 'Calcular', 'Ative o JavaScript para calcular.', 'Referências do cálculo', 'Os dados são processados no seu navegador e não são enviados ao servidor.'),
    'zh-CN': ('请选择', '计算', '请启用 JavaScript 后再计算。', '计算依据与参考资料', '输入内容只在浏览器中处理，不会发送到服务器。'),
}

_SHARED_KEYS = ('choose', 'calculate', 'noscript', 'sources_heading', 'privacy')

COPY = {
    **{
        ('bmi_calculator', locale): {
            'reference': 'international',
            **dict(zip(_SHARED_KEYS, _SHARED[locale])),
            **copy,
        }
        for locale, copy in _BMI.items()
    },
    **{
        ('baby_blood_type_calculator', locale): {
            'sources': _ABO_SOURCES,
            **dict(zip(_SHARED_KEYS, _SHARED[locale])),
            **copy,
        }
        for locale, copy in _ABO.items()
    },
}
