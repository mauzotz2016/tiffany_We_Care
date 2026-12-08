// Actions: create (admin only) | list (admin + manager). Roles: admin, manager, or a department (ict, maintenance...)
import { Client, Users, ID, Query } from 'node-appwrite';

export default async ({ req, res, error }) => {
  try {
    const p = typeof req.body === 'string' && req.body ? JSON.parse(req.body) : (req.body || {});
    const client = new Client().setEndpoint(process.env.APPWRITE_FUNCTION_API_ENDPOINT)
      .setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID)
      .setKey(req.headers['x-appwrite-key'] || process.env.APPWRITE_API_KEY);
    const users = new Users(client);

    const caller = req.headers['x-appwrite-user-id'];
    const me = caller ? await users.get(caller) : null;
    const isAdmin = !!me && me.labels.includes('admin'), isMgr = !!me && me.labels.includes('manager');
    if (!isAdmin && !isMgr) return res.json({ success: false, message: 'Admins and managers only.' }, 403);

    if (p.action === 'list') {
      const l = await users.list([Query.limit(100)]);
      return res.json({ success: true, users: l.users.map(u => ({ id: u.$id, name: u.name, email: u.email, labels: u.labels })) });
    }

    if (!isAdmin) return res.json({ success: false, message: 'Only admin can create users.' }, 403);
    const { name, email, password, role } = p;
    if (!name || !email || !password || !role) return res.json({ success: false, message: 'Weka jina, email, password, na role.' }, 400);
    const u = await users.create(ID.unique(), email, undefined, password, name);
    const r = String(role).toLowerCase();
    const labels = r === 'admin' ? ['admin'] : ['staff', r];
    await users.updateLabels(u.$id, labels);
    return res.json({ success: true, user: { id: u.$id, name: u.name, email: u.email, labels } });
  } catch (err) {
    error(err.message);
    return res.json({ success: false, message: err.message }, 500);
  }
};
