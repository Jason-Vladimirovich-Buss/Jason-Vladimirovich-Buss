const USERNAME = "Jason-Vladimirovich-Buss";
const API = "https://api.github.com";

function isoDate(date) {
  return date.toISOString();
}

async function githubGraphQL(query, variables) {
  const token = process.env.GH_STATS_TOKEN;
  if (!token) throw new Error("GH_STATS_TOKEN is required for authenticated GitHub telemetry.");
  const response = await fetch(API + "/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "jason-live-profile-telemetry"
    },
    body: JSON.stringify({ query, variables })
  });
  const result = await response.json();
  if (!response.ok || result.errors?.length) {
    throw new Error(result.errors?.map(error => error.message).join("; ") || `GitHub GraphQL returned ${response.status}`);
  }
  return result.data.user;
}

export async function fetchTelemetry() {
  const to = new Date();
  const from = new Date(to.getTime() - 365 * 24 * 60 * 60 * 1000);
  const query = `
    query($login: String!, $from: DateTime!, $to: DateTime!, $userId: ID!) {
      user(login: $login) {
        id
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          totalIssueContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions
          totalRepositoriesWithContributedCommits
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
          totalCount
          nodes {
            isPrivate
            defaultBranchRef {
              target {
                ... on Commit {
                  history(author: { id: $userId }, first: 0) { totalCount }
                }
              }
            }
            languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node { name color }
              }
            }
          }
        }
      }
    }`;
  const user = await githubGraphQL(query, {
    login: USERNAME,
    userId: "MDQ6VXNlcjEwNjE5ODc2Nw==",
    from: isoDate(from),
    to: isoDate(to)
  });
  if (!user) throw new Error("GitHub user was not found.");

  const collection = user.contributionsCollection;
  const days = collection.contributionCalendar.weeks.flatMap(week => week.contributionDays);
  const recentDays = days.slice(-30);
  const languages = new Map();
  let privateRepositories = 0;
  let publicRepositories = 0;
  let allOwnedRepoCommits = 0;
  for (const repository of user.repositories.nodes) {
    if (repository.isPrivate) privateRepositories++;
    else publicRepositories++;
    allOwnedRepoCommits += repository.defaultBranchRef?.target?.history?.totalCount || 0;
    for (const edge of repository.languages.edges) {
      const current = languages.get(edge.node.name) || { name: edge.node.name, color: edge.node.color, bytes: 0 };
      current.bytes += edge.size;
      languages.set(edge.node.name, current);
    }
  }

  return {
    username: USERNAME,
    period: "last 365 days",
    totalContributions: collection.contributionCalendar.totalContributions,
    commits: allOwnedRepoCommits,
    commitsLast365Days: collection.totalCommitContributions,
    commitsScope: "authored commits on default branches of owned repositories",
    issues: collection.totalIssueContributions,
    pullRequests: collection.totalPullRequestContributions,
    reviews: collection.totalPullRequestReviewContributions,
    contributedRepositories: collection.totalRepositoriesWithContributedCommits,
    privateContributions: collection.restrictedContributionsCount,
    repositories: user.repositories.totalCount,
    privateRepositories,
    publicRepositories,
    repositoryInventoryReturned: user.repositories.nodes.length,
    recent30Days: recentDays.map(day => ({ date: day.date, count: day.contributionCount })),
    languages: [...languages.values()].sort((a, b) => b.bytes - a.bytes).slice(0, 6),
    updatedAt: to.toISOString()
  };
}
