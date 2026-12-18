export function computeRepoScorecard(repository, stats, readme = '') {
  if (!repository) return null;

  const now = Date.now();
  const pushedAt = repository.pushed_at ? new Date(repository.pushed_at).getTime() : 0;
  const daysSincePush = pushedAt ? Math.max(0, (now - pushedAt) / 86400000) : 999;

  // 1. Momentum (0-100): recent push + 12-week commit velocity
  const weeks = Array.isArray(stats?.commitActivity) ? stats.commitActivity : [];
  const last12WeeksCommits = weeks.slice(-12).reduce((sum, w) => sum + (w.total || 0), 0);
  let momentum = 20;
  if (daysSincePush <= 7) momentum = 70;
  else if (daysSincePush <= 30) momentum = 58;
  else if (daysSincePush <= 90) momentum = 42;
  else if (daysSincePush <= 180) momentum = 28;
  momentum = Math.min(100, momentum + Math.min(30, Math.round(last12WeeksCommits / 4)));
  if (repository.archived) momentum = Math.min(momentum, 15);

  // 2. Community (0-100): stars, forks, contributor breadth
  const stars = repository.stargazers_count || 0;
  const forks = repository.forks_count || 0;
  const contributorsCount = stats?.contributors?.length || 0;
  const starScore = Math.min(45, Math.round(Math.log10(stars + 1) * 10));
  const forkScore = Math.min(25, Math.round(Math.log10(forks + 1) * 7));
  const contribScore = Math.min(30, contributorsCount * 3);
  const community = Math.min(100, starScore + forkScore + contribScore);

  // 3. Governance & Docs (0-100): license, description, homepage, topics, README
  let governance = 15;
  if (repository.license?.spdx_id && repository.license.spdx_id !== 'NOASSERTION') governance += 25;
  if (repository.description) governance += 15;
  if (repository.homepage) governance += 15;
  if ((repository.topics || []).length >= 3) governance += 15;
  if (readme && readme.length > 500) governance += 15;
  governance = Math.min(100, governance);

  // 4. Release Discipline (0-100)
  const releases = stats?.releases || [];
  let releaseScore = 25;
  if (releases.length > 0) {
    releaseScore = 60 + Math.min(25, releases.length * 5);
    const latestRel = releases[0]?.published_at || releases[0]?.created_at;
    if (latestRel) {
      const daysSinceRel = (now - new Date(latestRel).getTime()) / 86400000;
      if (daysSinceRel <= 90) releaseScore += 15;
    }
  }
  releaseScore = Math.min(100, releaseScore);

  // 5. Maintenance (0-100): issue closure ratio + active status
  const openIssues = stats?.issueCounts?.open;
  const closedIssues = stats?.issueCounts?.closed;
  let maintenance = repository.archived ? 20 : 65;
  if (typeof openIssues === 'number' && typeof closedIssues === 'number' && openIssues + closedIssues > 0) {
    const closeRatio = closedIssues / (openIssues + closedIssues);
    maintenance = Math.round(35 + closeRatio * 65);
  }
  if (repository.archived) maintenance = Math.min(maintenance, 25);

  const overall = Math.round(
    momentum * 0.24 +
      community * 0.22 +
      governance * 0.18 +
      releaseScore * 0.16 +
      maintenance * 0.2
  );

  let grade = 'C';
  if (overall >= 90) grade = 'A+';
  else if (overall >= 82) grade = 'A';
  else if (overall >= 74) grade = 'B+';
  else if (overall >= 65) grade = 'B';
  else if (overall >= 55) grade = 'C+';

  // Bus factor analysis from top contributors
  const topContribs = stats?.contributors || [];
  const totalTopCommits = topContribs.reduce((sum, c) => sum + (c.contributions || 0), 0);
  const topShare =
    totalTopCommits > 0 && topContribs[0]
      ? Math.round((topContribs[0].contributions / totalTopCommits) * 100)
      : null;

  let busFactorLabel = 'Unknown';
  let busFactorStatus = 'neutral';
  if (topShare !== null) {
    if (topShare >= 75) {
      busFactorLabel = `High Concentration (${topShare}% by ${topContribs[0].login})`;
      busFactorStatus = 'warn';
    } else if (topShare >= 50) {
      busFactorLabel = `Moderate (${topShare}% by ${topContribs[0].login})`;
      busFactorStatus = 'caution';
    } else {
      busFactorLabel = `Well Distributed (top author ${topShare}%)`;
      busFactorStatus = 'good';
    }
  }

  return {
    overall,
    grade,
    dimensions: [
      { label: 'Momentum', score: momentum },
      { label: 'Community', score: community },
      { label: 'Docs & License', score: governance },
      { label: 'Releases', score: releaseScore },
      { label: 'Maintenance', score: maintenance },
    ],
    busFactor: {
      topShare,
      label: busFactorLabel,
      status: busFactorStatus,
      contributorCount: topContribs.length,
    },
  };
}

const KNOWN_STACK = {
  react: 'React',
  'react-dom': 'React',
  next: 'Next.js',
  vue: 'Vue',
  svelte: 'Svelte',
  tailwindcss: 'Tailwind CSS',
  typescript: 'TypeScript',
  vite: 'Vite',
  express: 'Express',
  fastify: 'Fastify',
  nestjs: 'NestJS',
  '@nestjs/core': 'NestJS',
  axios: 'Axios',
  'chart.js': 'Chart.js',
  jest: 'Jest',
  vitest: 'Vitest',
  playwright: 'Playwright',
  prisma: 'Prisma',
  drizzle: 'Drizzle ORM',
  'drizzle-orm': 'Drizzle ORM',
  fastapi: 'FastAPI',
  django: 'Django',
  flask: 'Flask',
  pytorch: 'PyTorch',
  torch: 'PyTorch',
  numpy: 'NumPy',
  pandas: 'Pandas',
  pydantic: 'Pydantic',
  tokio: 'Tokio',
  serde: 'Serde',
  axum: 'Axum',
};

export function parseDependencyManifest(filename, content) {
  if (!filename || !content) return null;
  const lower = filename.toLowerCase();

  if (lower === 'package.json') {
    try {
      const pkg = JSON.parse(content);
      const deps = Object.entries(pkg.dependencies || {}).map(([name, version]) => ({
        name,
        version,
        url: `https://www.npmjs.com/package/${name}`,
      }));
      const devDeps = Object.entries(pkg.devDependencies || {}).map(([name, version]) => ({
        name,
        version,
        url: `https://www.npmjs.com/package/${name}`,
      }));
      const detectedStack = Array.from(
        new Set(
          [...deps, ...devDeps]
            .map((d) => KNOWN_STACK[d.name.toLowerCase()])
            .filter(Boolean)
        )
      );
      return {
        ecosystem: 'npm / Node.js',
        packageName: pkg.name,
        version: pkg.version,
        scripts: Object.keys(pkg.scripts || {}),
        dependencies: deps,
        devDependencies: devDeps,
        detectedStack,
      };
    } catch {
      return null;
    }
  }

  if (lower === 'requirements.txt') {
    const lines = content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#') && !l.startsWith('-'));
    const deps = lines.slice(0, 60).map((line) => {
      const match = line.match(/^([a-zA-Z0-9_.-]+)(.*)$/);
      const name = match ? match[1] : line;
      const version = match && match[2] ? match[2].trim() : 'latest';
      return { name, version, url: `https://pypi.org/project/${name}/` };
    });
    const detectedStack = Array.from(
      new Set(deps.map((d) => KNOWN_STACK[d.name.toLowerCase()]).filter(Boolean))
    );
    return {
      ecosystem: 'Python / PyPI',
      dependencies: deps,
      devDependencies: [],
      detectedStack,
    };
  }

  if (lower === 'cargo.toml') {
    const deps = [];
    let inDeps = false;
    content.split(/\r?\n/).forEach((raw) => {
      const line = raw.trim();
      if (line.startsWith('[')) {
        inDeps = /^\[dependencies\]$/i.test(line);
        return;
      }
      if (inDeps && line && !line.startsWith('#')) {
        const eq = line.indexOf('=');
        if (eq > 0) {
          const name = line.slice(0, eq).trim();
          const version = line.slice(eq + 1).trim().replace(/^"|"$/g, '');
          deps.push({ name, version, url: `https://crates.io/crates/${name}` });
        }
      }
    });
    const detectedStack = Array.from(
      new Set(deps.map((d) => KNOWN_STACK[d.name.toLowerCase()]).filter(Boolean))
    );
    return {
      ecosystem: 'Rust / Cargo',
      dependencies: deps,
      devDependencies: [],
      detectedStack,
    };
  }

  return null;
}

export function summarizeFileTree(tree = []) {
  const blobs = tree.filter((item) => item.type === 'blob');
  const categories = {
    source: 0,
    tests: 0,
    docs: 0,
    config: 0,
    styles: 0,
  };

  blobs.forEach((file) => {
    const path = (file.path || '').toLowerCase();
    if (/(^|\/)(test|tests|__tests__|spec)\b|\.(test|spec)\./.test(path)) {
      categories.tests += 1;
    } else if (/\.(md|mdx|rst|txt)$/.test(path)) {
      categories.docs += 1;
    } else if (/\.(css|scss|sass|less)$/.test(path)) {
      categories.styles += 1;
    } else if (/\.(json|yml|yaml|toml|lock|ini|env|rc)$|dockerfile|makefile/.test(path)) {
      categories.config += 1;
    } else {
      categories.source += 1;
    }
  });

  return {
    totalFiles: blobs.length,
    totalFolders: tree.filter((item) => item.type === 'tree').length,
    categories,
  };
}
