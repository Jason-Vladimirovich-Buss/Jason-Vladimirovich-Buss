const USERNAME = "Jason-Vladimirovich-Buss";
const API = "https://api.github.com";
const headers = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "jason-live-profile-api"
};

async function github(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: { ...headers, ...(process.env.GH_STATS_TOKEN ? { Authorization: `Bearer ${process.env.GH_STATS_TOKEN}` } : {}), ...options.headers }
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`GitHub API ${response.status}: ${detail.slice(0, 300)}`);
  }
  return response.json();
}

export async function fetchStats() {
  const repos = [];
  if (process.env.GH_STATS_TOKEN) {
    for (let page = 1; ; page++) {
      const batch = await github(`/user/repos?visibility=all&affiliation=owner&per_page=100&page=${page}&sort=updated`);
      repos.push(...batch);
      if (batch.length < 100) break;
    }
  } else {
    for (let page = 1; ; page++) {
      const batch = await github(`/users/${USERNAME}/repos?per_page=100&page=${page}&type=owner&sort=updated`);
      repos.push(...batch);
      if (batch.length < 100) break;
    }
  }

  const publicRepositories = repos.filter(repo => !repo.private).length;
  const privateRepositories = process.env.GH_STATS_TOKEN
    ? repos.filter(repo => repo.private).length
    : null;

  let projects = null;
  let projectsError = null;
  if (process.env.GH_STATS_TOKEN) {
    try {
      const result = await github("/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: "query($login:String!){user(login:$login){projectsV2(first:100){totalCount}}}",
          variables: { login: USERNAME }
        })
      });
      if (result.errors?.length) throw new Error(result.errors.map(error => error.message).join("; "));
      projects = result.data?.user?.projectsV2?.totalCount ?? null;
    } catch (error) {
      projectsError = error.message;
    }
  }

  return {
    username: USERNAME,
    repositories: repos.length,
    publicRepositories,
    privateRepositories,
    projects,
    stars: repos.reduce((total, repo) => total + Number(repo.stargazers_count || 0), 0),
    visibility: process.env.GH_STATS_TOKEN ? "authenticated" : "public-only",
    projectsError,
    updatedAt: new Date().toISOString()
  };
}
