export const canManageProject = (user, project) => Boolean(user) && (user.is_admin || project.owner_id === user.id);
