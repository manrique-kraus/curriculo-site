/**
 * TODAS as informações do currículo ficam neste arquivo.
 *
 * O jogo, os painéis, o currículo rápido e a versão impressa leem daqui.
 * Textos que mudam com o idioma usam { pt, en }; os demais são texto simples.
 * Para atualizar o site, edite só este arquivo e rode `npm test`.
 */
export const curriculo = {
  pessoa: {
    nome: 'Manrique Kraus',
    idade: 26,
    local: { pt: 'Guarapuava, Paraná, Brasil', en: 'Guarapuava, Paraná, Brazil' },
    titulo: {
      pt: 'Engenheiro mecatrônico e mestrando em Nanociências e Biociências',
      en: 'Mechatronics engineer and Master’s student in Nanosciences and Biosciences',
    },
    objetivo: {
      pt: 'Contribuir com organização, responsabilidade e eficiência para as metas da empresa, buscando crescimento e desenvolvimento na carreira.',
      en: 'To bring organization, responsibility and efficiency to the company’s goals while growing and developing my career.',
    },
    // Texto do dossiê secreto (painel "Sobre")
    sobre: {
      pt: 'Manrique Kraus é graduado em Engenharia Mecatrônica e possui duas pós-graduações: Desenvolvimento de Sistemas com Python e Inteligência Artificial e Machine Learning. Atualmente, é mestrando em Nanociências e Biociências e desenvolve um projeto que une inteligência artificial e baterias de carros elétricos.',
      en: 'Manrique Kraus holds a Bachelor’s degree in Mechatronics Engineering and two postgraduate qualifications: Systems Development with Python, and Artificial Intelligence and Machine Learning. He is currently a Master’s student in Nanosciences and Biosciences, conducting a project that combines artificial intelligence and electric car batteries.',
    },
  },

  contatos: [
    { tipo: 'whatsapp', rotulo: 'WhatsApp', url: 'https://wa.me/5542991433312' },
    { tipo: 'email', rotulo: 'krausmanrique@gmail.com', curto: 'E-mail', url: 'mailto:krausmanrique@gmail.com' },
    { tipo: 'linkedin', rotulo: 'Linkedin', url: 'https://www.linkedin.com/in/manrique-kraus-310984236' },
    { tipo: 'instagram', rotulo: 'Instagram', url: 'https://www.instagram.com/manriquekraus/' },
  ],

  // Da mais recente para a mais antiga
  formacao: [
    {
      periodo: { pt: '2026 – cursando', en: '2026 – in progress' },
      curso: { pt: 'Mestrado em Nanociências e Biociências', en: 'Master’s in Nanosciences and Biosciences' },
      instituicao: 'Unicentro – Universidade Estadual do Centro-Oeste',
      detalhe: { pt: 'Defesa prevista para o início de 2028', en: 'Defense expected in early 2028' },
    },
    {
      periodo: '2025',
      curso: {
        pt: 'Pós-graduação em Inteligência Artificial e Machine Learning',
        en: 'Postgraduate program in Artificial Intelligence and Machine Learning',
      },
      instituicao: 'Anhanguera',
      detalhe: { pt: 'EAD, concluída', en: 'Distance learning, completed' },
    },
    {
      periodo: '2024',
      curso: {
        pt: 'Pós-graduação em Desenvolvimento de Sistemas com Python',
        en: 'Postgraduate program in Systems Development with Python',
      },
      instituicao: 'UniCesumar',
      detalhe: { pt: 'EAD, concluída', en: 'Distance learning, completed' },
    },
    {
      periodo: '2018 – 2023',
      curso: { pt: 'Graduação em Engenharia Mecatrônica', en: 'Bachelor’s in Mechatronics Engineering' },
      instituicao: 'UniCesumar',
      detalhe: {
        pt: 'Semipresencial. TCC: Viabilidade ambiental e estrutural de veículos elétricos no Brasil',
        en: 'Blended learning. Final paper: Environmental and structural feasibility of electric vehicles in Brazil',
      },
    },
    {
      periodo: '2017',
      curso: { pt: 'Ensino médio', en: 'High school' },
      instituicao: 'Colégio Estadual Padre Chagas',
    },
  ],

  // `id` liga cada experiência a um lugar do jogo (ver js/ui/paineis.js)
  experiencias: [
    {
      id: 'surg',
      cargo: { pt: 'Estagiário, setor de Sinalização', en: 'Intern, Road Signage department' },
      empresa: 'SURG – Companhia de Serviços de Urbanização de Guarapuava',
      periodo: { pt: 'Dez/2023 – dez/2025', en: 'Dec 2023 – Dec 2025' },
      atividades: {
        pt: [
          'Registro e controle das ordens de serviço e dos valores a serem cobrados.',
          'Operação da plotter de recorte de películas usadas na fabricação de placas de sinalização.',
        ],
        en: [
          'Recorded and tracked service orders and the amounts to be billed.',
          'Operated the cutting plotter for the films used to make road signs.',
        ],
      },
    },
    {
      id: 'setran',
      cargo: { pt: 'Estagiário', en: 'Intern' },
      empresa: 'Setran – Secretaria de Trânsito e Transporte de Guarapuava',
      periodo: '2022',
      nota: { pt: 'Estágio obrigatório, 160 horas', en: 'Mandatory internship, 160 hours' },
      atividades: {
        pt: [
          'Análise de dados de acidentes no Power BI.',
          'Projeto de um site para arquivar os acidentes na cidade.',
          'Código em Python para converter latitude e longitude em endereço.',
          'Aprendizado do funcionamento de semáforos.',
          'Acompanhamento da instalação de lombadas eletrônicas.',
        ],
        en: [
          'Analyzed accident data in Power BI.',
          'Designed a website to archive the city’s accidents.',
          'Wrote Python code to convert latitude and longitude into addresses.',
          'Learned how traffic lights operate.',
          'Monitored the installation of electronic speed monitors.',
        ],
      },
    },
  ],

  pesquisa: {
    titulo: {
      pt: 'Inteligência artificial aplicada a baterias de íon-lítio de veículos elétricos',
      en: 'Artificial intelligence applied to lithium-ion batteries from electric vehicles',
    },
    situacao: { pt: 'Mestrado, em andamento', en: 'Master’s project, in progress' },
    descricao: {
      pt: 'Quando a bateria de um carro elétrico se aposenta, ela ainda pode ter uma segunda vida ou seguir para a reciclagem. O projeto estuda como a inteligência artificial pode apoiar essa decisão, com análise de bases públicas de degradação e agrupamento de dados (clustering).',
      en: 'When an electric car battery retires, it may still have a second life or go to recycling. The project studies how artificial intelligence can support that decision, by analyzing public degradation datasets and grouping data (clustering).',
    },
  },

  competencias: {
    pt: ['Tecnologia', 'Informática', 'Inovação', 'Inteligência artificial'],
    en: ['Technology', 'Computing', 'Innovation', 'Artificial intelligence'],
  },

  idiomas: [
    { idioma: { pt: 'Inglês', en: 'English' }, nivel: { pt: 'Básico/intermediário', en: 'Basic/intermediate' } },
    { idioma: { pt: 'Espanhol', en: 'Spanish' }, nivel: { pt: 'Básico', en: 'Basic' } },
  ],

  cursos: [
    {
      ano: '2018',
      nome: {
        pt: 'Capacitação em Administração (6 módulos de 24 h): Gestão de Pessoas, Assistente Administrativo, Saúde e Segurança, Empreendedorismo, Financeiro Contábil, Marketing e Mídias Sociais',
        en: 'Business Administration training (6 modules of 24 h): People Management, Administrative Assistant, Health and Safety, Entrepreneurship, Accounting and Finance, Marketing and Social Media',
      },
      instituicao: 'ACIG',
    },
    {
      ano: '2017',
      nome: { pt: 'Montagem, configuração e manutenção de microcomputador (42 h)', en: 'PC assembly, setup and maintenance (42 h)' },
      instituicao: 'Senac',
    },
    { ano: '2016', nome: { pt: 'Curso básico de Power BI (8 h)', en: 'Basic Power BI course (8 h)' }, instituicao: 'Empowerdata' },
    { ano: '2015', nome: { pt: 'Informática básica (12 h)', en: 'Basic computing (12 h)' }, instituicao: 'Buzzero' },
  ],
};
