import { useNav } from './nav'
import { Location } from './Shell'
import { Explorer, ObjectPage, Search } from './Views'
import { AccessManager, AssignmentLists, ClassificationManager, QueryBuilder, WorkflowDesigner } from './Admin'
import { Inbox } from './Inbox'

// Routed sub-locations
export default function Pages() {
  const { route, titleOf } = useNav()
  const k = route.loc + '?' + (route.q.uid || '') + (route.q.view || '')
  switch (route.loc) {
    case 'explorer': return <Explorer key={k} />
    case 'search': return <Search key={route.raw} />
    case 'obj': return <ObjectPage key={k} />
    case 'access': return <AccessManager />
    case 'classification': return <ClassificationManager />
    case 'assignment': return <AssignmentLists />
    case 'workflow': return <WorkflowDesigner />
    case 'querybuilder': return <QueryBuilder />
    case 'inbox': return <Inbox key={route.q.task || ''} />
    default: return <Location title={titleOf(route)}><div className="aw-emptyWorkarea"><div className="aw-emptyWorkarea-title">{titleOf(route)}</div></div></Location>
  }
}
