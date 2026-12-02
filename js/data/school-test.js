/**
 * Test «¿Qué corriente filosófica va contigo?»
 *
 * Cada respuesta parafrasea una postura característica de una o dos corrientes y les
 * suma puntos (2 = postura central, 1 = afín). La puntuación final de cada corriente se
 * normaliza por el máximo que podía obtener, para que ninguna salga favorecida por
 * aparecer en más respuestas (tools/check-data.js comprueba el equilibrio).
 *
 * Es un test orientativo para descubrir corrientes, no una clasificación rigurosa.
 *
 * TQ([pregunta es, pt], [[texto es, texto pt, { corriente: puntos }], ×4])
 */
const SCHOOL_TEST = { questions: [], profiles: {} };

function TQ(question, options) {
    SCHOOL_TEST.questions.push({
        text: { es: question[0], pt: question[1] },
        options: options.map(([es, pt, points]) => ({ text: { es, pt }, points }))
    });
}

TQ(['Ante un problema que no puedes controlar…', 'Diante de um problema que você não pode controlar…'], [
    ['Me centro en cómo respondo yo, no en lo que ocurre.', 'Concentro-me em como eu respondo, não no que acontece.', { estoicismo: 2, budismo: 1 }],
    ['Procuro no complicarme y evitar el malestar innecesario.', 'Procuro não me complicar e evitar o mal-estar desnecessário.', { epicureismo: 2, taoismo: 1 }],
    ['Dejo que las cosas sigan su curso sin forzarlas.', 'Deixo que as coisas sigam seu curso sem forçá-las.', { taoismo: 2, budismo: 1 }],
    ['Decido qué hacer, aunque no haya garantías.', 'Decido o que fazer, mesmo sem garantias.', { existencialismo: 2, pragmatismo: 1 }]
]);

TQ(['¿Qué es para ti una buena vida?', 'O que é para você uma vida boa?'], [
    ['Desarrollar mis capacidades y hacer bien lo que hago.', 'Desenvolver minhas capacidades e fazer bem o que faço.', { aristotelismo: 2, confucianismo: 1 }],
    ['Placeres sencillos, buenos amigos y tranquilidad.', 'Prazeres simples, bons amigos e tranquilidade.', { epicureismo: 2, taoismo: 1 }],
    ['Ser coherente con mis principios, pase lo que pase.', 'Ser coerente com meus princípios, aconteça o que acontecer.', { 'idealismo-aleman': 2, estoicismo: 1 }],
    ['Una vida que yo haya elegido y construido.', 'Uma vida que eu tenha escolhido e construído.', { existencialismo: 2 }]
]);

TQ(['¿Cómo decides qué es lo correcto?', 'Como você decide o que é correto?'], [
    ['Pienso en las consecuencias para todas las personas afectadas.', 'Penso nas consequências para todas as pessoas afetadas.', { utilitarismo: 2, pragmatismo: 1 }],
    ['Me pregunto si mi forma de actuar podría valer como regla para todos.', 'Pergunto-me se minha forma de agir poderia valer como regra para todos.', { 'idealismo-aleman': 2 }],
    ['Me pregunto qué haría una persona buena y sensata.', 'Pergunto-me o que faria uma pessoa boa e sensata.', { aristotelismo: 2, confucianismo: 1 }],
    ['Atiendo a la compasión y al sufrimiento que puedo evitar.', 'Atento à compaixão e ao sofrimento que posso evitar.', { budismo: 2, utilitarismo: 1 }]
]);

TQ(['Las normas sociales y las buenas formas…', 'As normas sociais e as boas maneiras…'], [
    ['Hacen mejor la convivencia: el respeto se aprende y se practica.', 'Tornam melhor a convivência: o respeito se aprende e se pratica.', { confucianismo: 2, aristotelismo: 1 }],
    ['Muchas son artificiales; prefiero vivir con sencillez y a mi manera.', 'Muitas são artificiais; prefiro viver com simplicidade e do meu jeito.', { cinismo: 2, taoismo: 1 }],
    ['Hay que examinarlas antes de aceptarlas.', 'É preciso examiná-las antes de aceitá-las.', { socratica: 2, existencialismo: 1 }],
    ['Las sigo si funcionan; si no, las cambiaría.', 'Sigo-as se funcionam; se não, as mudaria.', { pragmatismo: 2, utilitarismo: 1 }]
]);

TQ(['Con las posesiones materiales…', 'Com as posses materiais…'], [
    ['Cuanto menos necesito, más libre soy.', 'Quanto menos preciso, mais livre sou.', { cinismo: 2, estoicismo: 1 }],
    ['Las disfruto si llegan, pero mi bienestar no depende de ellas.', 'Desfruto delas se chegam, mas meu bem-estar não depende delas.', { estoicismo: 2, epicureismo: 1 }],
    ['Intento no apegarme: todo es pasajero.', 'Tento não me apegar: tudo é passageiro.', { budismo: 2, taoismo: 1 }],
    ['Son herramientas: valen por lo que me permiten hacer.', 'São ferramentas: valem pelo que me permitem fazer.', { pragmatismo: 2, aristotelismo: 1 }]
]);

TQ(['En una discusión, sueles…', 'Numa discussão, você costuma…'], [
    ['Hacer preguntas hasta llegar al fondo del asunto.', 'Fazer perguntas até chegar ao fundo da questão.', { socratica: 2 }],
    ['Buscar qué propuesta funciona mejor en la práctica.', 'Buscar que proposta funciona melhor na prática.', { pragmatismo: 2 }],
    ['Buscar un término medio razonable entre las posturas.', 'Buscar um meio-termo razoável entre as posturas.', { aristotelismo: 2, confucianismo: 1 }],
    ['Callar si la discusión no lleva a ninguna parte.', 'Calar se a discussão não leva a lugar nenhum.', { taoismo: 2, estoicismo: 1 }]
]);

TQ(['Cuando piensas en la muerte…', 'Quando você pensa na morte…'], [
    ['Recordarla me ayuda a vivir mejor y a no aplazar lo importante.', 'Lembrar dela me ajuda a viver melhor e a não adiar o importante.', { estoicismo: 2 }],
    ['No le temo: cuando ella llegue, yo ya no estaré.', 'Não a temo: quando ela chegar, eu já não estarei.', { epicureismo: 2 }],
    ['Me recuerda que soy yo quien da sentido a mi vida.', 'Lembra-me que sou eu quem dá sentido à minha vida.', { existencialismo: 2 }],
    ['Es parte del cambio continuo de todas las cosas.', 'É parte da mudança contínua de todas as coisas.', { budismo: 2, taoismo: 1 }]
]);

TQ(['¿Qué te preocupa más del mundo?', 'O que mais o preocupa no mundo?'], [
    ['Que haya tanto sufrimiento que podría evitarse.', 'Que haja tanto sofrimento que poderia ser evitado.', { utilitarismo: 2, budismo: 1 }],
    ['Que la gente no piense por sí misma.', 'Que as pessoas não pensem por si mesmas.', { socratica: 2, 'idealismo-aleman': 1 }],
    ['Que se pierdan el respeto, los vínculos y la educación.', 'Que se percam o respeito, os vínculos e a educação.', { confucianismo: 2 }],
    ['Que vivamos complicándonos con lo innecesario.', 'Que vivamos nos complicando com o desnecessário.', { cinismo: 2, epicureismo: 1 }]
]);

TQ(['¿Cómo te relacionas con tus emociones?', 'Como você se relaciona com suas emoções?'], [
    ['Las examino: muchas nacen de juicios que puedo cambiar.', 'Examino-as: muitas nascem de juízos que posso mudar.', { estoicismo: 2 }],
    ['Las observo pasar sin aferrarme a ellas.', 'Observo-as passar sem me apegar a elas.', { budismo: 2 }],
    ['Las acepto: también la angustia dice algo de mi libertad.', 'Aceito-as: também a angústia diz algo da minha liberdade.', { existencialismo: 2 }],
    ['Busco el equilibrio: ni reprimirlas ni dejarme arrastrar.', 'Busco o equilíbrio: nem reprimi-las nem me deixar arrastar.', { aristotelismo: 2 }]
]);

TQ(['Si tuvieras que elegir un lema…', 'Se tivesse de escolher um lema…'], [
    ['«Conócete a ti mismo».', '«Conhece-te a ti mesmo».', { socratica: 2 }],
    ['«Obra de modo que tu norma pueda valer para todos».', '«Age de modo que tua norma possa valer para todos».', { 'idealismo-aleman': 2 }],
    ['«Sé como el agua».', '«Seja como a água».', { taoismo: 2 }],
    ['«La mayor felicidad para el mayor número».', '«A maior felicidade para o maior número».', { utilitarismo: 2 }]
]);

TQ(['¿Qué haces cuando aprendes algo valioso?', 'O que você faz quando aprende algo valioso?'], [
    ['Practicarlo a diario hasta que forme parte de mí.', 'Praticá-lo diariamente até que faça parte de mim.', { confucianismo: 2, aristotelismo: 1 }],
    ['Probarlo en mi vida y quedarme con lo que funciona.', 'Testá-lo na minha vida e ficar com o que funciona.', { pragmatismo: 2 }],
    ['Prescindir de lo superfluo y quedarme con lo esencial.', 'Prescindir do supérfluo e ficar com o essencial.', { cinismo: 2, estoicismo: 1 }],
    ['Compartirlo con mis amigos en una buena conversación.', 'Compartilhá-lo com meus amigos numa boa conversa.', { epicureismo: 2, socratica: 1 }]
]);

TQ(['Ante una injusticia que ves a tu alrededor…', 'Diante de uma injustiça que você vê ao seu redor…'], [
    ['Actúo: si no hago nada, también estoy eligiendo.', 'Ajo: se não faço nada, também estou escolhendo.', { existencialismo: 2 }],
    ['Me pregunto qué respuesta reduciría más el daño.', 'Pergunto-me que resposta reduziria mais o dano.', { utilitarismo: 2, budismo: 1 }],
    ['Defiendo la dignidad de cada persona, sea cual sea el resultado.', 'Defendo a dignidade de cada pessoa, seja qual for o resultado.', { 'idealismo-aleman': 2, estoicismo: 1 }],
    ['La denuncio con ironía: muestro lo absurdo de la situación.', 'Denuncio-a com ironia: mostro o absurdo da situação.', { cinismo: 2, socratica: 1 }]
]);

/** Perfil de cada resultado: por qué encaja y tres conceptos para empezar. */
function TP(school, es, pt, concepts) {
    SCHOOL_TEST.profiles[school] = { text: { es, pt }, concepts };
}

TP('estoicismo', 'Buscas la serenidad distinguiendo lo que depende de ti de lo que no, y valoras el carácter por encima de las circunstancias.',
    'Você busca a serenidade distinguindo o que depende de você do que não depende, e valoriza o caráter acima das circunstâncias.',
    ['dicotomia-del-control', 'juicios-y-emociones', 'obstaculo-camino']);
TP('epicureismo', 'Valoras los placeres sencillos, la amistad y la tranquilidad, y desconfías de los deseos que nunca se sacian.',
    'Você valoriza os prazeres simples, a amizade e a tranquilidade, e desconfia dos desejos que nunca se saciam.',
    ['placer-y-ataraxia', 'deseos', 'amistad-epicurea']);
TP('cinismo', 'Desconfías de las convenciones y del lujo: cuanto menos necesitas, más libre te sientes.',
    'Você desconfia das convenções e do luxo: quanto menos precisa, mais livre se sente.',
    ['autarquia-cinica']);
TP('aristotelismo', 'Para ti la vida buena consiste en desarrollar tus capacidades con equilibrio y buen juicio, practicando las virtudes.',
    'Para você a vida boa consiste em desenvolver suas capacidades com equilíbrio e bom juízo, praticando as virtudes.',
    ['eudaimonia', 'virtud-habito', 'justo-medio']);
TP('socratica', 'Te importa examinar las ideas, preguntar y reconocer lo que no sabes antes de opinar.',
    'Importa-lhe examinar as ideias, perguntar e reconhecer o que não sabe antes de opinar.',
    ['ignorancia-socratica', 'vida-examinada', 'mayeutica']);
TP('taoismo', 'Prefieres fluir con las cosas en lugar de forzarlas, y valoras la sencillez y la flexibilidad.',
    'Você prefere fluir com as coisas em vez de forçá-las, e valoriza a simplicidade e a flexibilidade.',
    ['wu-wei', 'agua', 'tao']);
TP('budismo', 'Te atrae observar la mente sin aferrarte a ella y aliviar el sufrimiento propio y ajeno.',
    'Atrai-lhe observar a mente sem se apegar a ela e aliviar o sofrimento próprio e alheio.',
    ['anicca', 'atencion-plena', 'cuatro-nobles-verdades']);
TP('confucianismo', 'Valoras los vínculos, el respeto y el aprendizaje constante como base de una buena convivencia.',
    'Você valoriza os vínculos, o respeito e o aprendizado constante como base de uma boa convivência.',
    ['ren', 'aprender-y-practicar', 'regla-de-oro']);
TP('existencialismo', 'Sientes que eres tú quien da sentido a tu vida con tus decisiones, y asumes la libertad aunque inquiete.',
    'Você sente que é você quem dá sentido à sua vida com suas decisões, e assume a liberdade mesmo que inquiete.',
    ['existencia-precede-esencia', 'angustia', 'sisifo-feliz']);
TP('utilitarismo', 'Juzgas las acciones por sus consecuencias: lo correcto es lo que produce más bienestar para todos.',
    'Você julga as ações por suas consequências: o correto é o que produz mais bem-estar para todos.',
    ['principio-de-utilidad', 'placeres-superiores', 'principio-del-dano']);
TP('idealismo-aleman', 'Te guías por principios que podrían valer para cualquiera y tratas a las personas como fines, como en la ética de Kant.',
    'Você se guia por princípios que poderiam valer para qualquer um e trata as pessoas como fins, como na ética de Kant.',
    ['imperativo-categorico', 'humanidad-como-fin', 'sapere-aude']);
TP('pragmatismo', 'Pones a prueba las ideas por sus efectos prácticos y prefieres lo que funciona a las discusiones abstractas.',
    'Você testa as ideias por seus efeitos práticos e prefere o que funciona às discussões abstratas.',
    ['maxima-pragmatica', 'verdad-pragmatica', 'aprender-haciendo']);
