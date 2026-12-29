export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  const token = process.env.GH_STATS_TOKEN;
  if (!token) {
    return res.status(503).json({
      error: "Missing GH_STATS_TOKEN",
      setup: "Add a GitHub token with read access to repositories and projects as a Vercel Production environment variable."
    });
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Jason-Vladimirovich-Buss-Profile-Stats"
  };

  try {
    const repos = [];
    for (let page = 1; page <= 10; page++) {
      const response = await fetch(
        `https://api.github.com/user/repos?visibility=all&affiliation=owner&per_page=100&page=${page}&sort=updated`,
        { headers }
      );
      if (!response.ok) {
        const detail = await response.text();
        return res.status(response.status).json({ error: "GitHub repositories API failed", detail: detail.slice(0, 500) });
      }
      const batch = await response.json();
      repos.push(...batch);
      if (batch.length < 100) break;
    }

    const query = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ query: "query { viewer { projectsV2(first: 1) { totalCount } } }" })
    });
    const projectData = await query.json();
    if (!query.ok || projectData.errors) {
      return res.status(502).json({ error: "GitHub Projects API failed", detail: projectData.errors || projectData.message });
    }

    const publicRepos = repos.filter((repo) => !repo.private).length;
    const privateRepos = repos.filter((repo) => repo.private).length;
    const stars = repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);

    return res.status(200).json({
      updatedAt: new Date().toISOString(),
      source: "GitHub API",
      repositories: repos.length,
      publicRepositories: publicRepos,
      privateRepositories: privateRepos,
      stars,
      projects: projectData.data.viewer.projectsV2.totalCount
    });
  } catch (error) {
    return res.status(500).json({ error: "Stats request failed", detail: error.message });
  }
}
