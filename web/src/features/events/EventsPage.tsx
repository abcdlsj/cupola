import { useNavigate, useParams } from 'react-router-dom';
import { SegmentedControl, SegmentedControlItem } from '../../ui/controls';
import { SeverityPill } from '../../components/StatusPill';
import { MissingThing } from '../../components/NotFoundPage';
import { ErrorPanel, LoadingPage } from '../../components/States';
import { ApiError } from '../../data/api';
import { useEvent } from '../../data/queries';
import { relative, stamp } from '../../lib/format';
import { Facts, PageHead, Section } from '../../ui/kit';
import { Button, Link, Text, VStack } from '../../ui/primitives';
import { EventsList } from './EventsList';

export function EventsPage() {
  const navigate = useNavigate();
  return (
    <EventsList
      title="Events"
      level={1}
      leadingControls={
        <SegmentedControl
          label="Alerts view"
          value="events"
          onChange={(v) => {
            if (v === 'alerts') navigate('/alerts');
          }}
        >
          <SegmentedControlItem value="alerts" label="Alerts" />
          <SegmentedControlItem value="events" label="Events" />
        </SegmentedControl>
      }
    />
  );
}

const back = <Link href="/events">Events</Link>;

export function EventDetailPage() {
  const { eventId } = useParams();
  const query = useEvent(eventId);
  if (query.isPending) return <LoadingPage title="Event" />;
  if (query.isError && !(query.error instanceof ApiError && query.error.status === 404)) {
    return (
      <>
        <PageHead title={`Event ${eventId ?? ''}`} leading={back} />
        <ErrorPanel what="Couldn't load this event." onRetry={() => void query.refetch()} />
      </>
    );
  }
  if (!query.data) {
    return (
      <>
        <PageHead title="Not found" leading={back} />
        <MissingThing what={`No event has the id “${eventId ?? ''}”`} back="/events" backLabel="Back to events" />
      </>
    );
  }
  const event = query.data;
  const params = new URLSearchParams({
    kind: event.kind,
    severity: event.severity,
    node: event.node_id,
  });
  return (
    <>
      <PageHead
        leading={back}
        title={`Event ${event.id}`}
        desc={`${event.message} · ${stamp(event.ts)} UTC`}
        actions={<Button label="Alert me about this" href={`/alerts/rules/new?${params.toString()}`} />}
      />
      <VStack maxWidth={760}>
        <Section title="Event" actions={<SeverityPill severity={event.severity} />}>
          <Facts
            rows={[
              { label: 'Node', value: <Link href={`/nodes/${event.node_id}/events`} type="code">{event.node_id}</Link> },
              { label: 'Kind', value: event.kind },
              { label: 'Severity', value: event.severity },
              { label: 'Time', value: `${stamp(event.ts)} UTC · ${relative(event.ts, Date.now())}` },
              { label: 'Message', value: <Text justify="end">{event.message}</Text> },
              { label: 'Metadata', value: event.meta ?? '' },
            ]}
          />
          <Text type="supporting">
            An event rule can notify a webhook, ntfy, Discord, Slack or Telegram channel when events like this one occur. You can
            also create one from Alerts → New rule.
          </Text>
        </Section>
      </VStack>
    </>
  );
}
