(() => {
  const state = { token: '', technologies: [] };
  const levelNames = {
    iniciante: 'Iniciante',
    intermediario: 'Intermediário',
    avancado: 'Avançado',
  };
  const elements = {
    apiToken: document.querySelector('#api-token'),
    certificateFeedback: document.querySelector('#certificate-feedback'),
    certificateForm: document.querySelector('#certificate-form'),
    certificateResult: document.querySelector('#certificate-result'),
    certificateTrail: document.querySelector('#certificate-trail'),
    challengeFeedback: document.querySelector('#challenge-feedback'),
    challengeForm: document.querySelector('#challenge-form'),
    challengeResult: document.querySelector('#challenge-result'),
    challengeTechnology: document.querySelector('#challenge-technology'),
    challengeLevel: document.querySelector('#challenge-level'),
    connectionFeedback: document.querySelector('#connection-feedback'),
    connectionLabel: document.querySelector('#connection-label'),
    connectionPanel: document.querySelector('#connection-panel'),
    connectButtonLabel: document.querySelector('#connect-button-label'),
    connectIndicator: document.querySelector('.connect-indicator'),
    openToken: document.querySelector('#open-token'),
    studentName: document.querySelector('#student-name'),
    todayLabel: document.querySelector('#today-label'),
    tokenForm: document.querySelector('#token-form'),
    previewDate: document.querySelector('#preview-date'),
    previewSerial: document.querySelector('#preview-serial'),
    previewStudent: document.querySelector('#preview-student'),
    previewTrail: document.querySelector('#preview-trail'),
    trailCount: document.querySelector('#trail-count'),
    challengeCount: document.querySelector('#challenge-count'),
    trailGrid: document.querySelector('#trail-grid'),
    trailSectionCount: document.querySelector('#trail-section-count'),
  };

  function apiUrl(path) {
    const configuredBase = document
      .querySelector('meta[name="api-base-url"]')
      .content.trim()
      .replace(/\/+$/, '');
    return configuredBase ? `${configuredBase}${path}` : path;
  }

  function setConnected(connected) {
    elements.connectIndicator.classList.toggle('connected', connected);
    document.querySelector('.status-dot').classList.toggle('connected', connected);
    elements.connectButtonLabel.textContent = connected
      ? 'API conectada'
      : 'Conectar API';
    elements.connectionLabel.textContent = connected
      ? 'API conectada'
      : 'API desconectada';
  }

  async function apiRequest(url, options = {}) {
    if (!state.token) {
      throw new Error('Conecte à API usando seu token Bearer para continuar.');
    }

    const requestUrl = apiUrl(url);
    let response;
    try {
      response = await fetch(requestUrl, {
        ...options,
        headers: {
          Authorization: `Bearer ${state.token}`,
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...options.headers,
        },
      });
    } catch (error) {
      setConnected(false);
      console.error(`Falha de rede ao acessar ${requestUrl}:`, error);
      const apiOrigin = new URL(requestUrl, window.location.href).origin;
      const networkMessage =
        window.location.protocol === 'file:'
          ? 'A interface foi aberta diretamente do sistema de arquivos. Inicie a API e abra http://127.0.0.1:3000 no navegador.'
          : `Não foi possível acessar a API em ${apiOrigin}. Verifique se o servidor está em execução, se API_TOKEN está configurado e se a porta corresponde à URL.`;
      throw new Error(
        `${networkMessage} Se frontend e API estiverem em origens diferentes, confira também api-base-url e WEB_ORIGIN.`,
      );
    }

    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      console.error(`A API retornou uma resposta inválida para ${url}:`, error);
      throw new Error('A API retornou uma resposta inválida. Tente novamente.');
    }

    if (!response.ok) {
      if (response.status === 401) {
        state.token = '';
        setConnected(false);
      }
      throw new Error(
        payload.erro ||
          payload.error ||
          `A API respondeu com erro ${response.status}.`,
      );
    }
    setConnected(true);
    return payload;
  }

  async function downloadCertificate(filename) {
    let response;
    try {
      response = await fetch(
        apiUrl(`/certificados/${encodeURIComponent(filename)}`),
        { headers: { Authorization: `Bearer ${state.token}` } },
      );
    } catch (error) {
      console.error('Falha de rede ao baixar certificado:', error);
      throw new Error(
        'Não foi possível baixar o PDF. Verifique a conexão com a API e tente novamente.',
      );
    }

    if (!response.ok) {
      let payload = {};
      try {
        payload = await response.json();
      } catch (error) {
        console.error('Resposta inválida ao baixar certificado:', error);
      }
      throw new Error(
        payload.erro ||
          payload.error ||
          `Não foi possível baixar o PDF (${response.status}).`,
      );
    }
    return response.blob();
  }

  function setFeedback(element, message, isError = true) {
    element.textContent = message;
    element.classList.toggle('success-message', !isError);
  }

  function createTrailCard(technology) {
    const column = document.createElement('div');
    column.className = 'col-12 col-md-6 col-xl-4';
    const card = document.createElement('article');
    card.className = 'trail-card card h-100';
    card.dataset.theme = technology.nome.toLowerCase().replace(/[^a-z0-9]/g, '');

    const head = document.createElement('div');
    head.className = 'trail-card-head';
    const logo = document.createElement('span');
    logo.className = 'trail-logo';
    logo.setAttribute('aria-hidden', 'true');
    logo.textContent = technology.nome.slice(0, 2).toUpperCase();
    const levelCount = document.createElement('span');
    levelCount.className = 'trail-level-count';
    levelCount.textContent = `${Object.keys(technology.trilhas).length} NÍVEIS`;
    head.append(logo, levelCount);

    const title = document.createElement('h3');
    title.textContent = technology.nome;
    const description = document.createElement('p');
    description.className = 'trail-card-description';
    description.textContent = technology.descricao;

    const levels = document.createElement('div');
    levels.className = 'trail-levels';
    let moduleCount = 0;
    for (const [level, modules] of Object.entries(technology.trilhas)) {
      const chip = document.createElement('span');
      chip.className = 'level-chip';
      chip.textContent = levelNames[level] || level;
      levels.append(chip);
      moduleCount += modules.length;
    }

    const footer = document.createElement('div');
    footer.className = 'trail-card-footer';
    const modulesLabel = document.createElement('span');
    modulesLabel.textContent = `${moduleCount} módulos para descobrir`;
    const explore = document.createElement('button');
    explore.className = 'trail-explore';
    explore.type = 'button';
    explore.textContent = 'Explorar ↗';

    const moduleList = document.createElement('div');
    moduleList.className = 'trail-module-list';
    moduleList.hidden = true;
    for (const [level, modules] of Object.entries(technology.trilhas)) {
      const group = document.createElement('div');
      group.className = 'trail-module-group';
      const levelTitle = document.createElement('strong');
      levelTitle.textContent = levelNames[level] || level;
      const list = document.createElement('ul');
      for (const module of modules) {
        const item = document.createElement('li');
        item.textContent = module.titulo;
        list.append(item);
      }
      group.append(levelTitle, list);
      moduleList.append(group);
    }
    explore.addEventListener('click', () => {
      moduleList.hidden = !moduleList.hidden;
      explore.textContent = moduleList.hidden ? 'Explorar ↗' : 'Recolher ↑';
    });

    footer.append(modulesLabel, explore);
    card.append(head, title, description, levels, footer, moduleList);
    column.append(card);
    return column;
  }

  function fillTechnologySelects(technologies) {
    const options = technologies.map(
      ({ nome }) => new Option(nome, nome),
    );
    elements.challengeTechnology.replaceChildren(...options);
    elements.certificateTrail.replaceChildren(
      new Option('Selecione uma trilha', '', true, true),
      ...technologies.map(({ nome }) => new Option(nome, nome)),
    );
    updateChallengeLevels();
  }

  function updateChallengeLevels() {
    const technology = state.technologies.find(
      ({ nome }) => nome === elements.challengeTechnology.value,
    );
    const availableLevels = technology ? Object.keys(technology.trilhas) : [];
    elements.challengeLevel.replaceChildren(
      ...availableLevels.map(
        (level) => new Option(levelNames[level] || level, level),
      ),
    );
  }

  async function loadCatalog() {
    const { tecnologias } = await apiRequest('/tecnologias');
    state.technologies = await Promise.all(
      tecnologias.map(async (item) => {
        const response = await apiRequest(
          `/trilha/${encodeURIComponent(item.nome)}`,
        );
        return { ...item, ...response };
      }),
    );

    elements.trailGrid.replaceChildren(
      ...state.technologies.map(createTrailCard),
    );
    elements.trailCount.textContent = String(state.technologies.length).padStart(
      2,
      '0',
    );
    elements.trailSectionCount.textContent =
      `${String(state.technologies.length).padStart(2, '0')} TECNOLOGIAS`;
    elements.challengeCount.textContent = String(
      tecnologias.reduce((total, item) => total + item.niveis.length * 2, 0),
    );
    fillTechnologySelects(state.technologies);
  }

  function createChallengeResult(challenge) {
    elements.challengeResult.replaceChildren();
    const title = document.createElement('h3');
    title.textContent = challenge.titulo;
    const description = document.createElement('p');
    description.textContent = challenge.descricao;
    const objective = document.createElement('p');
    objective.textContent = challenge.objetivo;
    elements.challengeResult.append(title, description, objective);
    if (Array.isArray(challenge.habilidades)) {
      const skillsLabel = document.createElement('strong');
      skillsLabel.textContent = 'Habilidades desenvolvidas';
      const skills = document.createElement('ul');
      for (const skill of challenge.habilidades) {
        const item = document.createElement('li');
        item.textContent = skill;
        skills.append(item);
      }
      elements.challengeResult.append(skillsLabel, skills);
    }
    elements.challengeResult.hidden = false;
  }

  elements.openToken.addEventListener('click', () => {
    elements.connectionPanel.hidden = !elements.connectionPanel.hidden;
    if (!elements.connectionPanel.hidden) elements.apiToken.focus();
  });

  elements.tokenForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const token = elements.apiToken.value.trim();
    if (new TextEncoder().encode(token).length < 32) {
      setFeedback(
        elements.connectionFeedback,
        'O token precisa ter pelo menos 32 bytes.',
      );
      return;
    }

    state.token = token;
    try {
      await loadCatalog();
      setConnected(true);
      elements.connectionPanel.hidden = true;
      elements.apiToken.value = '';
      setFeedback(elements.connectionFeedback, '');
    } catch (error) {
      state.token = '';
      setConnected(false);
      setFeedback(elements.connectionFeedback, error.message);
    }
  });

  elements.challengeTechnology.addEventListener(
    'change',
    updateChallengeLevels,
  );
  elements.challengeForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    elements.challengeFeedback.textContent = '';
    elements.challengeResult.hidden = true;
    const button = elements.challengeForm.querySelector(
      'button[type="submit"]',
    );
    button.disabled = true;
    button.textContent = 'Buscando desafio...';
    try {
      const technology = encodeURIComponent(
        elements.challengeTechnology.value,
      );
      const level = encodeURIComponent(elements.challengeLevel.value);
      const challenge = await apiRequest(`/desafio/${technology}/${level}`);
      createChallengeResult(challenge);
    } catch (error) {
      setFeedback(elements.challengeFeedback, error.message);
    } finally {
      button.disabled = false;
      button.innerHTML = 'Sortear desafio <span aria-hidden="true">↗</span>';
    }
  });

  elements.certificateForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    elements.certificateFeedback.textContent = '';
    elements.certificateResult.hidden = true;
    const button = elements.certificateForm.querySelector(
      'button[type="submit"]',
    );
    button.disabled = true;
    button.textContent = 'Gerando PDF...';

    try {
      const result = await apiRequest('/certificado', {
        method: 'POST',
        body: JSON.stringify({
          nomeAluno: elements.studentName.value,
          trilhaConcluida: elements.certificateTrail.value,
        }),
      });
      const { certificado } = result;
      elements.previewStudent.textContent = certificado.nomeAluno;
      elements.previewTrail.textContent = certificado.trilhaConcluida;
      elements.previewDate.textContent = new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(new Date(certificado.dataEmissao));
      elements.previewSerial.textContent =
        `GE · ${certificado.arquivo.slice(-12, -4).toUpperCase()}`;

      const pdfUrl = URL.createObjectURL(
        await downloadCertificate(certificado.arquivo),
      );
      const message = document.createElement('span');
      message.textContent = `Certificado de ${certificado.nomeAluno} pronto.`;
      const link = document.createElement('a');
      link.className = 'download-link';
      link.href = pdfUrl;
      link.download = certificado.arquivo;
      link.textContent = 'Baixar PDF ↓';
      link.addEventListener(
        'click',
        () => window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 60_000),
        { once: true },
      );
      elements.certificateResult.replaceChildren(message, link);
      elements.certificateResult.hidden = false;
      setFeedback(
        elements.certificateFeedback,
        'PDF gerado e salvo no servidor.',
        false,
      );
    } catch (error) {
      console.error('Falha ao gerar ou baixar certificado:', error);
      setFeedback(elements.certificateFeedback, error.message);
    } finally {
      button.disabled = false;
      button.innerHTML =
        'Gerar certificado <span aria-hidden="true">→</span>';
    }
  });

  function updateCertificatePreview() {
    elements.previewStudent.textContent =
      elements.studentName.value.trim() || 'Seu nome aqui';
    elements.previewTrail.textContent =
      elements.certificateTrail.value || 'Sua trilha';
  }
  elements.studentName.addEventListener('input', updateCertificatePreview);
  elements.certificateTrail.addEventListener('change', updateCertificatePreview);

  elements.todayLabel.textContent = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date());
  elements.previewDate.textContent = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const sections = [
    ...document.querySelectorAll('#inicio, #trilhas, #desafios, #certificados'),
  ];
  const navigationLinks = [
    ...document.querySelectorAll('.side-nav .nav-link'),
  ];
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      const visibleSection = entries
        .filter((entry) => entry.isIntersecting)
        .sort(
          (left, right) => right.intersectionRatio - left.intersectionRatio,
        )[0];
      if (!visibleSection) return;
      for (const link of navigationLinks) {
        link.classList.toggle(
          'active',
          link.getAttribute('href') === `#${visibleSection.target.id}`,
        );
      }
    },
    { rootMargin: '-20% 0px -65% 0px', threshold: [0, 0.1, 0.3] },
  );
  for (const section of sections) sectionObserver.observe(section);
})();
