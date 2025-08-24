# Wipe
CommentReaction.destroy_all if defined?(CommentReaction)
CardComment.destroy_all
CardActivity.destroy_all
Message.destroy_all if defined?(Message)
Card.destroy_all
List.destroy_all
BoardUser.destroy_all
Board.destroy_all
User.destroy_all

# Users
owner  = User.create!(email: 'owner@example.com',  password: 'password', first_name: 'Olivia', last_name: 'Owner')
member = User.create!(email: 'member@example.com', password: 'password', first_name: 'Mason',  last_name: 'Member')
qa     = User.create!(email: 'qa@example.com',     password: 'password', first_name: 'Quinn',  last_name: 'Analyst')
pm     = User.create!(email: 'pm@example.com',     password: 'password', first_name: 'Priya',  last_name: 'Manager')
dev    = User.create!(email: 'dev@example.com',    password: 'password', first_name: 'Diego',  last_name: 'Dev')

# Helper
def mk_board(title, desc, owner, users)
  b = owner.boards.create!(title: title, description: desc)
  BoardUser.create!(board: b, user: owner, role: 'owner')
  users.each { |u| BoardUser.find_or_create_by!(board: b, user: u, role: 'member') }
  b
end
def mk_lists(board)
  {
    todo:  board.lists.create!(title: 'To Do',  position: 0),
    doing: board.lists.create!(title: 'Doing',  position: 1),
    review:board.lists.create!(title: 'QA Review',  position: 2),
    done:  board.lists.create!(title: 'Done',   position: 3)
  }
end
def mk_card(list, attrs, user=nil)
  c = list.cards.create!({ position: (list.cards.maximum(:position) || -1) + 1 }.merge(attrs))
  CardActivity.create!(card: c, user: user, action: 'created', metadata: { list_id: list.id })
  c
end

# Board 1: Demo Project
b1 = mk_board('Demo Project', 'Kanban + chat + comments + activity.', owner, [member, qa, pm, dev])
l1 = mk_lists(b1)
c1 = mk_card(l1[:todo],  { title: 'Auth: JWT login/signup',     status: 'todo',        priority: 'high',   assignee_id: dev.id, story_points: 5 }, dev)
c2 = mk_card(l1[:doing], { title: 'Implement drag & drop',      status: 'in_progress', priority: 'high',   assignee_id: dev.id, story_points: 8 }, dev)
c3 = mk_card(l1[:review],{ title: 'Board filters by assignee',  status: 'qa_review',   priority: 'medium', assignee_id: qa.id,  story_points: 3 }, qa)
c4 = mk_card(l1[:done],  { title: 'ActionCable chat channel',   status: 'done',        priority: 'low',    assignee_id: member.id, story_points: 2 }, member)

cc1 = CardComment.create!(card: c2, user: dev,  body: 'Drag & drop works; persisting order next.')
cc2 = CardComment.create!(card: c2, user: qa,   body: 'Test case added for reordering.', parent: cc1)
CardActivity.create!(card: c2, user: dev, action: 'updated', metadata: { status: ['todo','in_progress'] })

b1.messages.create!(user: owner,  body: 'Welcome to SprintTrack!')
b1.messages.create!(user: pm,     body: 'Sprint 1 scope confirmed.')
b1.messages.create!(user: qa,     body: 'QA ready.')

# Board 2: Website Revamp
b2 = mk_board('Website Revamp', 'Marketing site redesign & CMS migration.', pm, [owner, dev, qa])
l2 = mk_lists(b2)
mk_card(l2[:todo],  { title: 'Hero section copy & art',      status: 'todo',        priority: 'medium', assignee_id: owner.id, story_points: 3 }, owner)
mk_card(l2[:doing], { title: 'CMS content model (Blog)',     status: 'in_progress', priority: 'high',   assignee_id: pm.id,    story_points: 5 }, pm)
mk_card(l2[:review],{ title: 'Responsive nav QA',            status: 'qa_review',   priority: 'medium', assignee_id: qa.id,    story_points: 2 }, qa)
mk_card(l2[:done],  { title: 'Brand color tokens',           status: 'done',        priority: 'low',    assignee_id: dev.id,   story_points: 1 }, dev)

# Board 3: Mobile App (iOS)
b3 = mk_board('Mobile App (iOS)', 'v1.0 onboarding & analytics.', owner, [dev, qa])
l3 = mk_lists(b3)
mk_card(l3[:todo],  { title: 'Onboarding carousel UX',       status: 'todo',        priority: 'high',   assignee_id: pm.id,    story_points: 5 }, pm)
mk_card(l3[:doing], { title: 'Segment analytics integration',status: 'in_progress', priority: 'medium', assignee_id: dev.id,   story_points: 3 }, dev)
mk_card(l3[:done],  { title: 'Dark mode styles',             status: 'done',        priority: 'low',    assignee_id: dev.id,   story_points: 2 }, dev)

puts "Seeded: #{Board.count} boards, #{Card.count} cards, #{CardComment.count} comments."
