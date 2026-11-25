// Caminho principal do portal, no computador e no celular em pé:
// a escola cadastra uma criança → ela entra pela turma com a senha de figuras → joga uma partida →
// a gestora vê a partida no painel. E o visitante, que joga só dizendo a idade.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const CSRF = { 'x-guara-csrf': '1' };
const PASSWORD = 'senha-forte-1';

type School = {
  email: string;
  token: string;
  orgId: string;
  code: string;
  kidId: string;
  guardianCode: string;
};

/** Escola nova pela API (mais rápido e independente da tela de cadastro), com uma turma e a Lia. */
async function login(page: Page, email: string) {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL('**/painel**');
}

async function newSchool(request: APIRequestContext, tag: string): Promise<School> {
  const email = `gestora-${tag}-${Date.now()}@e2e.test`;
  const r = await request.post('/api/auth/signup', {
    headers: CSRF,
    data: { name: 'Gestora E2E', email, password: PASSWORD, kind: 'school', orgName: 'Escola E2E' },
  });
  expect(r.status()).toBe(201);
  const { accessToken: token, me } = await r.json();
  const orgId = me.memberships[0].orgId as string;
  const auth = { ...CSRF, authorization: `Bearer ${token}` };
  const [group] = await (await request.get(`/api/orgs/${orgId}/groups`, { headers: auth })).json();
  const kid = await request.post(`/api/orgs/${orgId}/children`, {
    headers: auth,
    // senha de figuras: 3ª e 6ª figuras da grade
    data: { name: 'Lia', birthMonth: '2019-03', groupId: group.id, pin: [2, 5] },
  });
  expect(kid.status()).toBe(201);
  const k = await kid.json();
  return { email, token, orgId, code: group.code, kidId: k.id, guardianCode: k.guardianCode };
}

test.describe('escola, criança e painel', () => {
  test.describe.configure({ mode: 'serial' });
  let school: School;
  let kidPage: Page;

  test.beforeAll(async ({ browser, request }, info) => {
    school = await newSchool(request, info.project.name);
    kidPage = await browser.newPage();
  });
  test.afterAll(async () => kidPage.close());

  test('a criança entra pelo código da turma com a senha de figuras', async () => {
    const page = kidPage;
    await page.goto('/turma');
    await page.getByLabel('Código da turma').fill(school.code.toLowerCase());
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.getByRole('button', { name: /Lia/ }).click();
    await expect(page.getByText('Toque nas suas duas figuras')).toBeVisible();
    const figures = page.locator('div.grid.grid-cols-3 > button');
    await figures.nth(2).click();
    await figures.nth(5).click();
    await page.waitForURL('**/jogos');
    await expect(page.getByText('Lia').first()).toBeVisible();
  });

  test('joga uma partida e ela chega ao servidor', async ({ request }) => {
    const page = kidPage;
    await page.goto('/jogar/conta-bolhas');
    await page.getByRole('button', { name: /Jogar/ }).click();
    // responde o primeiro item: toca nos números até acertar (o errado deixa tentar de novo)
    const numbers = page.getByRole('button', { name: /^\d+$/ });
    await expect(numbers.first()).toBeVisible();
    const prompt = await page.getByText('Quantas figuras tem aqui?').first().innerText();
    expect(prompt).toBeTruthy();
    for (const n of await numbers.allInnerTexts()) {
      await page.waitForTimeout(900); // resposta rápida demais não mede
      const b = page.getByRole('button', { name: n, exact: true });
      if (!(await b.isEnabled({ timeout: 1000 }).catch(() => false))) continue;
      await b.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(400);
      const fresh = await numbers.allInnerTexts();
      if (!fresh.includes(n)) break; // acertou: veio o item seguinte
    }
    await page.waitForTimeout(800);
    await page.getByRole('button', { name: 'Sair do jogo' }).click();
    await page.waitForURL('**/jogos');
    // a fila do aparelho manda a partida em seguida
    await expect
      .poll(async () => {
        const r = await request.get(`/api/orgs/${school.orgId}/children`, {
          headers: { ...CSRF, authorization: `Bearer ${school.token}` },
        });
        return (await r.json())[0]?.sessions;
      })
      .toBe(1);
  });

  test('a gestora entra e vê a partida no painel da criança', async ({ page }) => {
    await login(page, school.email);
    await page.goto(`/painel/crianca/${school.kidId}`);
    await expect(page.getByRole('heading', { name: 'Lia', level: 1 })).toBeVisible();
    // a resposta do jogo virou domínio (frase do alto) e a partida aparece no resumo da semana
    await expect(page.getByText('Lia está aprendendo a contar objetos até 10.')).toBeVisible();
    await expect(page.getByText('1 partida deixada no meio')).toBeVisible();
  });

  test('o responsável vê o exemplo do resumo semanal e cancela pelo link do e-mail', async ({
    page,
    request,
  }, info) => {
    const email = `familia-${info.project.name}-${Date.now()}@e2e.test`;
    const r = await request.post('/api/auth/signup', {
      headers: CSRF,
      data: {
        name: 'Mãe da Lia',
        email,
        password: PASSWORD,
        kind: 'guardian',
        guardianCode: school.guardianCode,
      },
    });
    expect(r.status()).toBe(201);
    const auth = { ...CSRF, authorization: `Bearer ${(await r.json()).accessToken}` };
    await request.put('/api/me/prefs', { headers: auth, data: { weeklyEmail: true } });

    await login(page, email);
    await page.goto('/painel/conta');
    await expect(page.getByRole('checkbox')).toBeChecked();
    await page.getByRole('button', { name: 'Ver como fica o e-mail desta semana' }).click();
    await expect(page.getByText('A semana de Lia no GuaráGames')).toBeVisible();
    await expect(
      page.frameLocator('iframe[title="Exemplo do e-mail"]').getByText(/Lia brincou em 1 dia/),
    ).toBeVisible();

    // o link "parar de receber" do e-mail abre a página que pede um clique
    const { html } = await (await request.get('/api/me/weekly-email/preview', { headers: auth })).json();
    const link = new URL(/href="([^"]*\/descadastrar\?t=[^"]+)"/.exec(html)![1]!.replace(/&amp;/g, '&'));
    await page.goto(link.pathname + link.search);
    await page.getByRole('button', { name: 'Parar de receber' }).click();
    await expect(page.getByText(/Pronto: você não vai mais receber/)).toBeVisible();
    const me = await (await request.get('/api/me', { headers: auth })).json();
    expect(me.weeklyEmail).toBe(false);
  });
});

test('visitante joga só dizendo a idade', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Jogar agora' }).click();
  await page.getByRole('button', { name: '6 anos' }).click();
  await page.waitForURL('**/jogos');
  await expect(page.getByRole('radio', { name: /^Tudo/ })).toBeChecked();
});
