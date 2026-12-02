/**
 * Obras principales de cada autor (no exhaustivo).
 *
 * W(autorId, estado, obras, nota?)
 *   estado: 'books'     obras propias conservadas
 *           'fragments' solo se conservan fragmentos o citas de otros autores
 *           'compiled'  no escribió: sus enseñanzas las recogieron discípulos
 *           'none'      no se conserva ningún escrito
 *   obras:  [fecha, título en español, título en portugués]
 *   nota:   [es, pt] aclaración opcional
 *
 * Las fechas son de primera publicación (o composición aproximada en la Antigüedad).
 * El enlace de consulta de cada obra lo genera la interfaz (búsqueda en Google Libros,
 * y Proyecto Gutenberg para autores en dominio público).
 */
const WORKS = {};

function W(author, status, works, note = null) {
    WORKS[author] = {
        status,
        works: works.map(([year, es, pt]) => ({ year, title: { es, pt: pt || es } })),
        note: note ? { es: note[0], pt: note[1] } : null
    };
}

// ======================= GRECIA CLÁSICA =======================
W('tales', 'none', [], ['No se conserva ningún escrito; lo conocemos por Aristóteles y Heródoto.', 'Não se conserva nenhum escrito; o conhecemos por Aristóteles e Heródoto.']);
W('anaximandro', 'fragments', [['s. VI a.C.', 'Sobre la naturaleza (perdida)', 'Sobre a natureza (perdida)']],
  ['Se conserva un único fragmento, citado por Simplicio.', 'Conserva-se um único fragmento, citado por Simplício.']);
W('anaximenes', 'none', [], ['Su obra se perdió; la conocemos por testimonios posteriores.', 'Sua obra se perdeu; a conhecemos por testemunhos posteriores.']);
W('heraclito', 'fragments', [['c. 500 a.C.', 'Sobre la naturaleza (fragmentos)', 'Sobre a natureza (fragmentos)']],
  ['Se conservan unos 130 fragmentos citados por autores posteriores (numeración Diels-Kranz).', 'Conservam-se cerca de 130 fragmentos citados por autores posteriores (numeração Diels-Kranz).']);
W('parmenides', 'fragments', [['c. 475 a.C.', 'Poema «Sobre la naturaleza» (fragmentos)', 'Poema «Sobre a natureza» (fragmentos)']]);
W('zenon-de-elea', 'none', [], ['Su libro se perdió; sus paradojas nos llegan por Aristóteles y Simplicio.', 'Seu livro se perdeu; seus paradoxos nos chegam por Aristóteles e Simplício.']);
W('leucipo', 'none', [], ['Se le atribuyen «La gran cosmología» y «Sobre la mente», ambas perdidas.', 'Atribuem-se a ele «A grande cosmologia» e «Sobre a mente», ambas perdidas.']);
W('democrito', 'fragments', [['s. V–IV a.C.', 'Fragmentos éticos y físicos', 'Fragmentos éticos e físicos']],
  ['Escribió decenas de obras, todas perdidas; quedan fragmentos y testimonios.', 'Escreveu dezenas de obras, todas perdidas; restam fragmentos e testemunhos.']);
W('socrates', 'none', [], ['No escribió nada. Lo conocemos por los diálogos de Platón, los escritos de Jenofonte y la comedia «Las nubes» de Aristófanes.',
  'Não escreveu nada. O conhecemos pelos diálogos de Platão, pelos escritos de Xenofonte e pela comédia «As nuvens» de Aristófanes.']);
W('platon', 'books', [
  ['c. 399–390 a.C.', 'Apología de Sócrates', 'Apologia de Sócrates'],
  ['c. 385 a.C.', 'Banquete', 'O banquete'],
  ['c. 385 a.C.', 'Fedón', 'Fédon'],
  ['c. 375 a.C.', 'República', 'A República'],
  ['c. 369 a.C.', 'Teeteto', 'Teeteto']],
  ['Las fechas de los diálogos son aproximadas y discutidas.', 'As datas dos diálogos são aproximadas e discutidas.']);
W('aristoteles', 'books', [
  ['s. IV a.C.', 'Ética a Nicómaco', 'Ética a Nicômaco'],
  ['s. IV a.C.', 'Política', 'Política'],
  ['s. IV a.C.', 'Metafísica', 'Metafísica'],
  ['s. IV a.C.', 'Física', 'Física'],
  ['s. IV a.C.', 'Poética', 'Poética']],
  ['Lo conservado son en buena parte apuntes de sus lecciones; sus obras publicadas para el público se perdieron.', 'O que se conserva são em boa parte anotações de suas aulas; suas obras publicadas para o público se perderam.']);
W('teofrasto', 'books', [['s. IV–III a.C.', 'Los caracteres', 'Os caracteres'], ['s. IV–III a.C.', 'Historia de las plantas', 'História das plantas']]);

// ======================= HELENISMO Y ROMA =======================
W('antistenes', 'none', [], ['Sus numerosas obras se perdieron.', 'Suas numerosas obras se perderam.']);
W('diogenes', 'none', [], ['Se le atribuyeron diálogos y tragedias ya en la Antigüedad, pero no se conservan y su autoría se dudaba.', 'Atribuíram-lhe diálogos e tragédias já na Antiguidade, mas não se conservam e sua autoria era duvidosa.']);
W('crates', 'fragments', [['s. IV–III a.C.', 'Fragmentos poéticos', 'Fragmentos poéticos']]);
W('zenon-de-citio', 'fragments', [['c. 300 a.C.', 'República (perdida)', 'República (perdida)']], ['Solo quedan fragmentos y testimonios, sobre todo en Diógenes Laercio.', 'Restam apenas fragmentos e testemunhos, sobretudo em Diógenes Laércio.']);
W('cleantes', 'fragments', [['s. III a.C.', 'Himno a Zeus', 'Hino a Zeus']]);
W('crisipo', 'fragments', [['s. III a.C.', 'Fragmentos lógicos y éticos', 'Fragmentos lógicos e éticos']], ['Escribió más de 700 obras según la tradición; todas perdidas salvo fragmentos.', 'Escreveu mais de 700 obras segundo a tradição; todas perdidas exceto fragmentos.']);
W('epicuro', 'books', [
  ['s. IV–III a.C.', 'Carta a Meneceo', 'Carta a Meneceu'],
  ['s. IV–III a.C.', 'Carta a Heródoto', 'Carta a Heródoto'],
  ['s. IV–III a.C.', 'Máximas capitales', 'Máximas principais'],
  ['s. IV–III a.C.', 'Sentencias Vaticanas', 'Sentenças Vaticanas']],
  ['Sus cartas y máximas se conservan gracias a Diógenes Laercio (libro X); de sus 300 rollos casi todo se perdió.', 'Suas cartas e máximas se conservam graças a Diógenes Laércio (livro X); de seus 300 rolos quase tudo se perdeu.']);
W('seneca', 'books', [
  ['c. 49', 'Sobre la brevedad de la vida', 'Sobre a brevidade da vida'],
  ['c. 41–49', 'Sobre la ira', 'Sobre a ira'],
  ['c. 62–65', 'Cartas a Lucilio', 'Cartas a Lucílio'],
  ['c. 62', 'Sobre la tranquilidad del alma', 'Sobre a tranquilidade da alma']]);
W('musonio', 'compiled', [['s. I', 'Disertaciones (recogidas por su alumno Lucio)', 'Diatribes (recolhidas por seu aluno Lúcio)']]);
W('epicteto', 'compiled', [
  ['c. 108', 'Disertaciones (por Arriano)', 'Diatribes (por Arriano)'],
  ['c. 125', 'Enquiridión o Manual (por Arriano)', 'Encheiridion ou Manual (por Arriano)']],
  ['No escribió: su alumno Arriano de Nicomedia puso por escrito sus lecciones.', 'Não escreveu: seu aluno Arriano de Nicomédia pôs por escrito suas lições.']);
W('marco-aurelio', 'books', [['c. 170–180', 'Meditaciones', 'Meditações']]);
W('amonio', 'none', [], ['No dejó escritos.', 'Não deixou escritos.']);
W('plotino', 'books', [['c. 253–270 (ed. 301)', 'Enéadas', 'Enéadas']], ['Las editó su discípulo Porfirio tras su muerte.', 'Foram editadas por seu discípulo Porfírio após sua morte.']);
W('porfirio', 'books', [['c. 268–270', 'Isagoge', 'Isagoge'], ['c. 301', 'Vida de Plotino', 'Vida de Plotino']]);

// ======================= CHINA E INDIA =======================
W('laozi', 'books', [['s. IV a.C.?', 'Tao Te Ching', 'Tao Te Ching']], ['La fecha y la autoría de la obra son discutidas.', 'A data e a autoria da obra são discutidas.']);
W('zhuangzi', 'books', [['s. IV–III a.C.', 'Zhuangzi', 'Zhuangzi']], ['Los «capítulos interiores» (1–7) se le atribuyen; el resto es de su escuela.', 'Os «capítulos interiores» (1–7) lhe são atribuídos; o resto é de sua escola.']);
W('confucio', 'compiled', [['s. V–III a.C.', 'Analectas (Lunyu)', 'Analectos (Lunyu)']], ['Recopilación de dichos y diálogos hecha por sus discípulos tras su muerte.', 'Compilação de ditos e diálogos feita por seus discípulos após sua morte.']);
W('mencio', 'books', [['s. IV a.C.', 'Mencio (Mengzi)', 'Mêncio (Mengzi)']]);
W('buda', 'compiled', [['transmisión oral; escrito en el s. I a.C.', 'Canon pali: Sutta Pitaka y Dhammapada', 'Cânone páli: Sutta Pitaka e Dhammapada']],
  ['No escribió: sus discursos se transmitieron oralmente y se pusieron por escrito siglos después.', 'Não escreveu: seus discursos foram transmitidos oralmente e postos por escrito séculos depois.']);
W('nagarjuna', 'books', [['s. II–III', 'Versos fundamentales del camino medio (Mulamadhyamakakarika)', 'Versos fundamentais do caminho do meio (Mulamadhyamakakarika)']]);
W('shantideva', 'books', [['s. VIII', 'Guía del estilo de vida del bodisatva (Bodhicaryavatara)', 'Guia do estilo de vida do bodisatva (Bodhicaryavatara)'], ['s. VIII', 'Compendio de enseñanzas (Shikshasamuccaya)', 'Compêndio de ensinamentos (Shikshasamuccaya)']]);
W('gita', 'books', [['s. V–II a.C.', 'Bhagavad Gita (Mahabharata, libro VI)', 'Bhagavad Gita (Mahabharata, livro VI)']]);
W('patanjali', 'books', [['s. II a.C. – IV d.C.', 'Yoga Sutras', 'Yoga Sutras']]);

// ======================= MEDIEVAL =======================
W('agustin', 'books', [
  ['387–395', 'Del libre albedrío', 'O livre-arbítrio'],
  ['397–400', 'Confesiones', 'Confissões'],
  ['400–416', 'Sobre la Trinidad', 'A Trindade'],
  ['413–426', 'La ciudad de Dios', 'A cidade de Deus']]);
W('anselmo', 'books', [['1076', 'Monologion', 'Monologion'], ['1077–1078', 'Proslogion', 'Proslogion'], ['1098', '¿Por qué Dios se hizo hombre? (Cur Deus homo)', 'Por que Deus se fez homem? (Cur Deus homo)']]);
W('alberto-magno', 'books', [['s. XIII', 'Comentarios a las obras de Aristóteles', 'Comentários às obras de Aristóteles'], ['s. XIII', 'Sobre los minerales', 'Sobre os minerais']]);
W('aquino', 'books', [
  ['c. 1252–1256', 'Sobre el ente y la esencia', 'O ente e a essência'],
  ['1259–1265', 'Suma contra los gentiles', 'Suma contra os gentios'],
  ['1265–1274', 'Suma Teológica', 'Suma Teológica']]);
W('ockham', 'books', [['c. 1323', 'Suma de lógica', 'Suma de lógica'], ['c. 1322–1324', 'Quodlibeta', 'Quodlibeta']]);

// ======================= MODERNA =======================
W('hobbes', 'books', [['1642', 'Sobre el ciudadano (De Cive)', 'Do cidadão (De Cive)'], ['1651', 'Leviatán', 'Leviatã'], ['1655', 'Sobre el cuerpo (De Corpore)', 'Do corpo (De Corpore)']]);
W('descartes', 'books', [
  ['1637', 'Discurso del método', 'Discurso do método'],
  ['1641', 'Meditaciones metafísicas', 'Meditações metafísicas'],
  ['1644', 'Principios de la filosofía', 'Princípios da filosofia'],
  ['1649', 'Las pasiones del alma', 'As paixões da alma']]);
W('elisabeth', 'books', [['1643–1649', 'Correspondencia con Descartes', 'Correspondência com Descartes']], ['No publicó obras; su pensamiento se conserva en sus cartas.', 'Não publicou obras; seu pensamento se conserva em suas cartas.']);
W('spinoza', 'books', [['1670', 'Tratado teológico-político', 'Tratado teológico-político'], ['1677', 'Ética demostrada según el orden geométrico (póstuma)', 'Ética demonstrada à maneira dos geômetras (póstuma)']]);
W('locke', 'books', [
  ['1689', 'Carta sobre la tolerancia', 'Carta sobre a tolerância'],
  ['1689', 'Dos tratados sobre el gobierno civil', 'Dois tratados sobre o governo'],
  ['1689', 'Ensayo sobre el entendimiento humano', 'Ensaio sobre o entendimento humano']]);
W('leibniz', 'books', [['1686', 'Discurso de metafísica', 'Discurso de metafísica'], ['1710', 'Ensayos de Teodicea', 'Ensaios de Teodiceia'], ['1714', 'Monadología', 'Monadologia']]);
W('berkeley', 'books', [['1710', 'Tratado sobre los principios del conocimiento humano', 'Tratado sobre os princípios do conhecimento humano'], ['1713', 'Tres diálogos entre Hilas y Filonús', 'Três diálogos entre Hilas e Filonous']]);
W('hume', 'books', [
  ['1739–1740', 'Tratado de la naturaleza humana', 'Tratado da natureza humana'],
  ['1748', 'Investigación sobre el entendimiento humano', 'Investigação sobre o entendimento humano'],
  ['1751', 'Investigación sobre los principios de la moral', 'Investigação sobre os princípios da moral'],
  ['1779', 'Diálogos sobre la religión natural (póstuma)', 'Diálogos sobre a religião natural (póstuma)']]);
W('rousseau', 'books', [['1755', 'Discurso sobre el origen de la desigualdad', 'Discurso sobre a origem da desigualdade'], ['1762', 'El contrato social', 'O contrato social'], ['1762', 'Emilio, o De la educación', 'Emílio, ou Da educação']]);
W('knutzen', 'books', [['1740', 'Prueba filosófica de la verdad de la religión cristiana', 'Prova filosófica da verdade da religião cristã']]);
W('kant', 'books', [
  ['1781 / 1787', 'Crítica de la razón pura', 'Crítica da razão pura'],
  ['1783', 'Prolegómenos a toda metafísica futura', 'Prolegômenos a toda metafísica futura'],
  ['1784', '¿Qué es la Ilustración?', 'O que é o Esclarecimento?'],
  ['1785', 'Fundamentación de la metafísica de las costumbres', 'Fundamentação da metafísica dos costumes'],
  ['1788', 'Crítica de la razón práctica', 'Crítica da razão prática'],
  ['1790', 'Crítica del juicio', 'Crítica da faculdade de julgar']]);
W('bentham', 'books', [['1776', 'Fragmento sobre el gobierno', 'Fragmento sobre o governo'], ['1789', 'Introducción a los principios de la moral y la legislación', 'Introdução aos princípios da moral e da legislação'], ['1791', 'El panóptico', 'O panóptico']]);
W('laplace', 'books', [['1796', 'Exposición del sistema del mundo', 'Exposição do sistema do mundo'], ['1799–1825', 'Tratado de mecánica celeste', 'Tratado de mecânica celeste'], ['1814', 'Ensayo filosófico sobre las probabilidades', 'Ensaio filosófico sobre as probabilidades']]);

// ======================= SIGLO XIX =======================
W('hegel', 'books', [
  ['1807', 'Fenomenología del espíritu', 'Fenomenologia do espírito'],
  ['1812–1816', 'Ciencia de la lógica', 'Ciência da lógica'],
  ['1817', 'Enciclopedia de las ciencias filosóficas', 'Enciclopédia das ciências filosóficas'],
  ['1820', 'Principios de la filosofía del derecho', 'Princípios da filosofia do direito']]);
W('schopenhauer', 'books', [['1818', 'El mundo como voluntad y representación', 'O mundo como vontade e representação'], ['1841', 'Los dos problemas fundamentales de la ética', 'Os dois problemas fundamentais da ética'], ['1851', 'Parerga y paralipómena', 'Parerga e paralipomena']]);
W('tocqueville', 'books', [['1835–1840', 'La democracia en América', 'A democracia na América'], ['1856', 'El Antiguo Régimen y la Revolución', 'O Antigo Regime e a Revolução']]);
W('mill', 'books', [['1843', 'Sistema de lógica', 'Sistema de lógica'], ['1859', 'Sobre la libertad', 'Sobre a liberdade'], ['1861 / 1863', 'El utilitarismo', 'O utilitarismo'], ['1869', 'El sometimiento de la mujer', 'A sujeição das mulheres']]);
W('kierkegaard', 'books', [['1843', 'O lo uno o lo otro', 'Ou-ou'], ['1843', 'Temor y temblor', 'Temor e tremor'], ['1844', 'El concepto de la angustia', 'O conceito de angústia'], ['1849', 'La enfermedad mortal', 'A doença para a morte']]);
W('marx', 'books', [
  ['1844 (publ. 1932)', 'Manuscritos económico-filosóficos', 'Manuscritos econômico-filosóficos'],
  ['1845–1846', 'La ideología alemana (con Engels)', 'A ideologia alemã (com Engels)'],
  ['1848', 'Manifiesto del Partido Comunista (con Engels)', 'Manifesto do Partido Comunista (com Engels)'],
  ['1867', 'El capital, libro I', 'O capital, livro I']]);
W('ritschl', 'books', [['1848–1854', 'Edición crítica de las comedias de Plauto', 'Edição crítica das comédias de Plauto']]);
W('nietzsche', 'books', [
  ['1872', 'El nacimiento de la tragedia', 'O nascimento da tragédia'],
  ['1882', 'La gaya ciencia', 'A gaia ciência'],
  ['1883–1885', 'Así habló Zaratustra', 'Assim falou Zaratustra'],
  ['1886', 'Más allá del bien y del mal', 'Além do bem e do mal'],
  ['1887', 'La genealogía de la moral', 'Genealogia da moral'],
  ['1888 (publ. 1908)', 'Ecce homo', 'Ecce homo']]);
W('brentano', 'books', [['1874', 'Psicología desde un punto de vista empírico', 'Psicologia do ponto de vista empírico'], ['1889', 'El origen del conocimiento moral', 'A origem do conhecimento moral']]);
W('peirce', 'books', [['1877', '«La fijación de la creencia» (artículo)', '«A fixação da crença» (artigo)'], ['1878', '«Cómo esclarecer nuestras ideas» (artículo)', '«Como tornar claras as nossas ideias» (artigo)']],
  ['No publicó ningún libro de filosofía en vida; sus escritos se reunieron en los «Collected Papers» (1931–1958).', 'Não publicou nenhum livro de filosofia em vida; seus escritos foram reunidos nos «Collected Papers» (1931–1958).']);
W('james', 'books', [['1890', 'Principios de psicología', 'Princípios de psicologia'], ['1897', 'La voluntad de creer', 'A vontade de crer'], ['1902', 'Las variedades de la experiencia religiosa', 'As variedades da experiência religiosa'], ['1907', 'Pragmatismo', 'Pragmatismo']]);
W('saussure', 'books', [['1916 (póstuma)', 'Curso de lingüística general', 'Curso de linguística geral']]);
W('dewey', 'books', [['1916', 'Democracia y educación', 'Democracia e educação'], ['1925', 'La experiencia y la naturaleza', 'Experiência e natureza'], ['1938', 'Experiencia y educación', 'Experiência e educação']]);
W('husserl', 'books', [['1900–1901', 'Investigaciones lógicas', 'Investigações lógicas'], ['1913', 'Ideas I', 'Ideias I'], ['1931', 'Meditaciones cartesianas', 'Meditações cartesianas'], ['1936', 'La crisis de las ciencias europeas', 'A crise das ciências europeias']]);
W('weber', 'books', [['1904–1905', 'La ética protestante y el espíritu del capitalismo', 'A ética protestante e o espírito do capitalismo'], ['1919', 'La política como vocación', 'A política como vocação'], ['1922 (póstuma)', 'Economía y sociedad', 'Economia e sociedade']]);

// ======================= SIGLO XX =======================
W('alain', 'books', [['1920', 'Sistema de las bellas artes', 'Sistema das belas-artes'], ['1925 / 1928', 'Charlas sobre la felicidad (Propos sur le bonheur)', 'Considerações sobre a felicidade (Propos sur le bonheur)']]);
W('russell', 'books', [['1910–1913', 'Principia Mathematica (con Whitehead)', 'Principia Mathematica (com Whitehead)'], ['1912', 'Los problemas de la filosofía', 'Os problemas da filosofia'], ['1945', 'Historia de la filosofía occidental', 'História da filosofia ocidental']]);
W('jaspers', 'books', [['1913', 'Psicopatología general', 'Psicopatologia geral'], ['1932', 'Filosofía', 'Filosofia'], ['1949', 'Origen y meta de la historia', 'Origem e meta da história']]);
W('ortega', 'books', [['1914', 'Meditaciones del Quijote', 'Meditações do Quixote'], ['1921', 'España invertebrada', 'Espanha invertebrada'], ['1930', 'La rebelión de las masas', 'A rebelião das massas']]);
W('heidegger', 'books', [['1927', 'Ser y tiempo', 'Ser e tempo'], ['1929', '¿Qué es metafísica?', 'Que é metafísica?'], ['1947', 'Carta sobre el humanismo', 'Carta sobre o humanismo']]);
W('wittgenstein', 'books', [['1921', 'Tractatus logico-philosophicus', 'Tractatus logico-philosophicus'], ['1953 (póstuma)', 'Investigaciones filosóficas', 'Investigações filosóficas'], ['1969 (póstuma)', 'Sobre la certeza', 'Da certeza']]);
W('gadamer', 'books', [['1960', 'Verdad y método', 'Verdade e método']]);
W('adorno', 'books', [['1944 / 1947', 'Dialéctica de la Ilustración (con Horkheimer)', 'Dialética do esclarecimento (com Horkheimer)'], ['1951', 'Minima moralia', 'Minima moralia'], ['1966', 'Dialéctica negativa', 'Dialética negativa']]);
W('canguilhem', 'books', [['1943 / 1966', 'Lo normal y lo patológico', 'O normal e o patológico']]);
W('arendt', 'books', [['1951', 'Los orígenes del totalitarismo', 'Origens do totalitarismo'], ['1958', 'La condición humana', 'A condição humana'], ['1963', 'Eichmann en Jerusalén', 'Eichmann em Jerusalém']]);
W('levinas', 'books', [['1961', 'Totalidad e infinito', 'Totalidade e infinito'], ['1974', 'De otro modo que ser, o más allá de la esencia', 'De outro modo que ser ou para lá da essência']]);
W('sartre', 'books', [['1938', 'La náusea', 'A náusea'], ['1943', 'El ser y la nada', 'O ser e o nada'], ['1944', 'A puerta cerrada', 'Entre quatro paredes'], ['1946', 'El existencialismo es un humanismo', 'O existencialismo é um humanismo'], ['1960', 'Crítica de la razón dialéctica', 'Crítica da razão dialética']]);
W('beauvoir', 'books', [['1947', 'Para una moral de la ambigüedad', 'Por uma moral da ambiguidade'], ['1949', 'El segundo sexo', 'O segundo sexo'], ['1954', 'Los mandarines', 'Os mandarins']]);
W('weil', 'books', [['1947 (póstuma)', 'La gravedad y la gracia', 'A gravidade e a graça'], ['1949 (póstuma)', 'Echar raíces', 'O enraizamento'], ['1951 (póstuma)', 'La condición obrera', 'A condição operária']],
  ['Casi toda su obra se publicó después de su muerte, a partir de cuadernos y cartas.', 'Quase toda a sua obra foi publicada depois de sua morte, a partir de cadernos e cartas.']);
W('levi-strauss', 'books', [['1949', 'Las estructuras elementales del parentesco', 'As estruturas elementares do parentesco'], ['1955', 'Tristes trópicos', 'Tristes trópicos'], ['1958', 'Antropología estructural', 'Antropologia estrutural'], ['1962', 'El pensamiento salvaje', 'O pensamento selvagem']]);
W('camus', 'books', [['1942', 'El extranjero', 'O estrangeiro'], ['1942', 'El mito de Sísifo', 'O mito de Sísifo'], ['1947', 'La peste', 'A peste'], ['1951', 'El hombre rebelde', 'O homem revoltado']]);
W('popper', 'books', [['1934', 'La lógica de la investigación científica', 'A lógica da pesquisa científica'], ['1945', 'La sociedad abierta y sus enemigos', 'A sociedade aberta e seus inimigos'], ['1963', 'Conjeturas y refutaciones', 'Conjecturas e refutações']]);
W('rawls', 'books', [['1971', 'Teoría de la justicia', 'Uma teoria da justiça'], ['1993', 'Liberalismo político', 'O liberalismo político']]);
W('foot', 'books', [['1967', '«El problema del aborto y la doctrina del doble efecto» (artículo)', '«O problema do aborto e a doutrina do duplo efeito» (artigo)'], ['2001', 'Bondad natural', 'Bondade natural']]);
W('lakatos', 'books', [['1976 (póstuma)', 'Pruebas y refutaciones', 'Provas e refutações'], ['1978 (póstuma)', 'La metodología de los programas de investigación científica', 'A metodologia dos programas de pesquisa científica']]);
W('kuhn', 'books', [['1957', 'La revolución copernicana', 'A revolução copernicana'], ['1962', 'La estructura de las revoluciones científicas', 'A estrutura das revoluções científicas']]);
W('feyerabend', 'books', [['1975', 'Contra el método', 'Contra o método'], ['1987', 'Adiós a la razón', 'Adeus à razão']]);
W('foucault', 'books', [['1961', 'Historia de la locura en la época clásica', 'História da loucura na idade clássica'], ['1966', 'Las palabras y las cosas', 'As palavras e as coisas'], ['1975', 'Vigilar y castigar', 'Vigiar e punir'], ['1976', 'Historia de la sexualidad I: La voluntad de saber', 'História da sexualidade I: A vontade de saber']]);
W('gettier', 'books', [['1963', '«¿Es el conocimiento creencia verdadera justificada?» (artículo)', '«Conhecimento é crença verdadeira justificada?» (artigo)']], ['Es célebre por un único artículo de tres páginas.', 'É célebre por um único artigo de três páginas.']);
W('habermas', 'books', [['1962', 'Historia y crítica de la opinión pública', 'Mudança estrutural da esfera pública'], ['1968', 'Conocimiento e interés', 'Conhecimento e interesse'], ['1981', 'Teoría de la acción comunicativa', 'Teoria do agir comunicativo'], ['1992', 'Facticidad y validez', 'Facticidade e validade']]);
W('derrida', 'books', [['1967', 'De la gramatología', 'Gramatologia'], ['1967', 'La escritura y la diferencia', 'A escritura e a diferença'], ['1972', 'Márgenes de la filosofía', 'Margens da filosofia'], ['1993', 'Espectros de Marx', 'Espectros de Marx']]);
W('bourdieu', 'books', [['1970', 'La reproducción (con J.-C. Passeron)', 'A reprodução (com J.-C. Passeron)'], ['1979', 'La distinción', 'A distinção'], ['1980', 'El sentido práctico', 'O senso prático']]);
W('gilligan', 'books', [['1982', 'La moral y la teoría (In a Different Voice)', 'Uma voz diferente']]);
W('vattimo', 'books', [['1983', 'El pensamiento débil (con P. A. Rovatti)', 'O pensamento fraco (com P. A. Rovatti)'], ['1985', 'El fin de la modernidad', 'O fim da modernidade'], ['1996', 'Creer que se cree', 'Acreditar em acreditar']]);
W('nozick', 'books', [['1974', 'Anarquía, Estado y utopía', 'Anarquia, Estado e utopia'], ['1981', 'Explicaciones filosóficas', 'Explicações filosóficas']]);
W('searle', 'books', [['1969', 'Actos de habla', 'Os atos de fala'], ['1980', '«Mentes, cerebros y programas» (artículo)', '«Mentes, cérebros e programas» (artigo)'], ['1995', 'La construcción de la realidad social', 'A construção da realidade social']]);
W('chalmers', 'books', [['1995', '«Afrontar el problema de la conciencia» (artículo)', '«Enfrentando o problema da consciência» (artigo)'], ['1996', 'La mente consciente', 'A mente consciente'], ['2022', 'Reality+', 'Reality+']]);
