import { Q, flow, steps, table, vs, bars } from '../kit.js';

export default [
  Q('pid-one', 'docker stop always takes 10 seconds, and running requests are cut off. Why?',
    'The stop signal does not reach your app. Docker sends SIGTERM to process 1, waits 10 seconds, and then kills it hard.',
    ['Often process 1 is a shell. `CMD npm start` as plain text starts `/bin/sh -c`, and the shell does not pass the signal on. Write a list instead: `CMD ["node", "server.js"]`.',
      'The app must also react. Process 1 has no default reaction to SIGTERM, so without your own handler nothing happens. Stop taking new requests, finish the old ones, close the database, and exit.',
      'In Kubernetes there is one more trap. The pod gets the signal at the same moment as it is removed from the list of addresses. For a second or two, new requests still arrive. A short `preStop` sleep of 5 seconds bridges this gap.'],
    vs(['CMD node server.js', 'Process 1 is a shell', 'Signal is lost', 'Killed after 10 s'], ['CMD ["node", "server.js"]', 'Process 1 is the app', 'Signal arrives', 'Ends cleanly']),
    ['Exit code 137 after docker stop means what?', 'The app did not end in time and was killed', 'The app ended cleanly', 'The image was not found', '137 = 128 + 9, and 9 is SIGKILL.'],
    `CMD ["node", "server.js"]

# server.js
# process.on('SIGTERM', () => {
#   server.close(async () => { await db.end(); process.exit(0); });
# });`),
  Q('service-silent', 'All pods are running, but the Service does not answer. How do you search?',
    'Go along the way of a request, step by step: DNS, Service, endpoints, pod, port. Most often the labels do not fit, or no pod is ready.',
    ['`kubectl get endpointslices -l kubernetes.io/service-name=shop` is the most useful command here. If the list is empty, the Service finds no pod. Compare its `selector` with the labels, letter by letter. Pods that are not ready are not used either.',
      'If there are addresses, check the port. `port` is that of the Service, and `targetPort` must be the one on which the app listens. The app must listen on 0.0.0.0, and not only on localhost.',
      'Then try from inside, with a small pod in the same namespace. If it works there and not from outside, the fault is in the Ingress. If it works by address but not by name, it is DNS. If nothing works, look for a NetworkPolicy.'],
    flow([['Endpoints empty?', 'labels or readiness'], ['Wrong targetPort?', 'compare with the app'], ['Works from inside?', 'then look at the Ingress'], ['Name or address?', 'DNS']]),
    ['The endpoints of a Service are empty, although 3 pods run. What is the most likely cause?', 'The selector does not fit the labels', 'The Service needs more memory', 'The image is too old', 'Or the pods are not ready. In both cases, the Service sends nothing to them.'],
    `kubectl get endpointslices -l kubernetes.io/service-name=shop
kubectl get svc shop -o jsonpath='{.spec.selector}{"\\n"}'
kubectl get pods --show-labels
kubectl run test --rm -it --image=curlimages/curl --restart=Never -- curl -sv http://shop:80/health`),
  Q('db-change', 'A new version needs a renamed database column. How do you release it without a break?',
    'In several small steps, so that the old and the new version can both work at any time: add, fill, switch, and remove much later.',
    ['During a rolling update, both versions run side by side for minutes. If you rename the column at once, the old version fails immediately. And you cannot go back.',
      'Steps: 1. Add the new column. 2. The app writes both and reads the old one. 3. Fill in the old rows in small portions. 4. The app reads the new one. 5. After some days, remove the old one. Each step is its own release, and each can be taken back.',
      'Do not run the change at the start of each pod, because five pods would then start it five times. Use one Job before the release. And watch the locks: adding an index in PostgreSQL needs `CONCURRENTLY`. Otherwise nobody can write to the table while it is built.'],
    steps([['Release 1', 'Column full_name is added.', 'old works'], ['Release 2', 'Writes both, reads name.', 'both work'], ['Fill', 'Old rows, 1,000 at a time.', 'both work'], ['Release 3', 'Reads full_name.', 'both work'], ['Release 4', 'Column name is removed.', 'done']]),
    ['When may the old column be removed?', 'When no running version uses it any more', 'In the same release that adds the new one', 'Before the old rows are filled', 'Otherwise the old pods, or a way back, would fail.'],
    `alter table users add column full_name text;                  -- release 1
update users set full_name = name
  where full_name is null and id between 1 and 1000;          -- in portions
create index concurrently on users (full_name);
alter table users drop column name;                           -- much later`),
  Q('evicted-pods', 'At night, pods are "Evicted", and always the wrong ones. How does Kubernetes choose?',
    'When a machine runs out of memory or disk, the kubelet removes pods. First those that use more than they have requested, and among them the ones with low priority.',
    ['The requests and limits decide the class. If both are equal for everything: Guaranteed, and it goes last. Only requests: Burstable. Nothing at all: BestEffort, and it goes first.',
      'So a pod without requests is a promise: "You may throw me out." Set the memory request to what the app really uses in normal operation. Setting it too low leads exactly to this problem.',
      'Give important things a `PriorityClass`. A `PodDisruptionBudget` does not help here. It only counts for planned work, such as updating a machine. Also look at the disk: logs and old images fill it, and this leads to evictions as well.'],
    table(['Class', 'When', 'Removed'], [['BestEffort', 'no requests', 'first'], ['Burstable', 'requests below limits', 'then, if above its request'], ['Guaranteed', 'requests = limits', 'last']]),
    ['A pod has no requests and no limits. What happens when memory runs out?', 'It is one of the first to go', 'It is protected, because it asked for nothing', 'It gets the memory of other pods', 'Its class is BestEffort.'],
    `kubectl get events --field-selector reason=Evicted
kubectl get pod shop-7d9f -o jsonpath='{.status.qosClass}{"\\n"}'
kubectl describe node worker-2 | grep -A 8 Conditions
kubectl top pod --sort-by=memory`),
  Q('canary-gitops', 'How do you bring out a new version so that a mistake hits only a few users?',
    'With a canary release: 5% of the traffic goes to the new version first. If errors and waiting times stay normal, it gets more, step by step. If not, it goes back by itself.',
    ['A rolling update only checks whether the pods are ready. It does not see that the new version calculates wrong prices.',
      'You need numbers that decide: the share of errors, the waiting time, and one from the business, such as orders per minute. Compare the new version with the old one at the same time, and not with yesterday. And wait long enough: with 5% of a small traffic, ten minutes say nothing.',
      'Tools such as Argo Rollouts or Flagger do this alone. With GitOps, the wanted state is in Git, and a program in the cluster keeps it that way. Going back is then a `git revert`, and everybody sees who changed what. Canary does not help with the database: both versions use the same one.'],
    flow([['5%', '10 minutes'], ['Errors normal?', 'compare with the old one'], ['25%, 50%', 'same check'], ['100%', 'or back to 0%']]),
    ['The canary has 2% errors, and the old version 0.1% at the same time. What should happen?', 'All traffic goes back to the old version', 'The canary gets more traffic to be sure', 'Both versions are stopped', 'The comparison at the same time shows that the new version is the cause.'],
    `apiVersion: argoproj.io/v1alpha1
kind: Rollout
spec:
  strategy:
    canary:
      steps:
        - setWeight: 5
        - pause: { duration: 10m }
        - analysis: { templates: [{ templateName: error-rate }] }
        - setWeight: 50
        - pause: { duration: 10m }`),
];
