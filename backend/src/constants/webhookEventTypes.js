const WEBHOOK_EVENTS = Object.freeze({
  REPOSITORY_CREATED: 'repository.created',
  REPOSITORY_UPDATED: 'repository.updated',
  REPOSITORY_DELETED: 'repository.deleted',
  REPOSITORY_STARRED: 'repository.starred',
  REPOSITORY_UNSTARRED: 'repository.unstarred',
  REPOSITORY_FORKED: 'repository.forked',
  PULL_REQUEST_OPENED: 'pull_request.opened',
  PULL_REQUEST_CLOSED: 'pull_request.closed',
  PULL_REQUEST_MERGED: 'pull_request.merged',
  PUSH: 'push',
  ISSUE_OPENED: 'issues.opened',
  ISSUE_CLOSED: 'issues.closed',
});

const WEBHOOK_EVENTS_LIST = Object.values(WEBHOOK_EVENTS);

export default WEBHOOK_EVENTS;
export { WEBHOOK_EVENTS_LIST };
