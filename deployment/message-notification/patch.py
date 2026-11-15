"""Add only message tap metadata to the pinned, deployed backend source."""
import ast
from pathlib import Path

path = Path('/app/inbox/views.py')
source = path.read_text()
tree = ast.parse(source)
targets = {'send_message', 'send_quest_message', 'send_submitted_quest_message',
           'send_ai_generated_user_quest_message'}
lines = source.splitlines(keepends=True)
edits = []
for function in tree.body:
    if not isinstance(function, ast.FunctionDef) or function.name not in targets:
        continue
    calls = [node for node in ast.walk(function) if isinstance(node, ast.Call)
             and isinstance(node.func, ast.Name) and node.func.id == 'send_push_to_user']
    if len(calls) != 1 or calls[0].keywords or len(calls[0].args) != 3:
        raise RuntimeError('Unexpected notification call in ' + function.name)
    call = calls[0]
    offset = sum(len(line) for line in lines[:call.end_lineno - 1]) + call.end_col_offset - 1
    if source[offset] != ')':
        raise RuntimeError('Unexpected call boundary')
    edits.append(offset)
    # Compare the complete AST afterward to prove no other behavior changed.
    call.keywords.append(ast.keyword(arg='data', value=ast.parse(
        "{'type': 'chat_message', 'chat_id': str(chat.chat_id)}", mode='eval').body))
if len(edits) != len(targets):
    raise RuntimeError('Missing expected message handlers')
updated = source
for offset in sorted(edits, reverse=True):
    updated = updated[:offset] + ", data={'type': 'chat_message', 'chat_id': str(chat.chat_id)}" + updated[offset:]
if ast.dump(tree) != ast.dump(ast.parse(updated)):
    raise RuntimeError('Unexpected source change')
compile(updated, str(path), 'exec')
path.write_text(updated)
print('Verified: only four message notification data arguments added')
