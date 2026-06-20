import FocalboardEmbed from '../../components/workspace/FocalboardEmbed';
import ChatPanel from '../../components/workspace/ChatPanel';

export default function WorkspacePage({ project, activeTab }) {
  if (activeTab === 'chat') {
    return <ChatPanel project={project} />;
  }
  return <FocalboardEmbed project={project} />;
}
