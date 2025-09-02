const { App } = require('@slack/bolt');

const app = new App({
	token: "",
	signingSecret: ""
});

(async () => {
	await app.start(process.env.PORT || 3000);
	console.log('⚡️ App is running!');

	const result = await app.client.chat.postMessage({
		channel: 'C09A48LUC3A', // replace with channel ID
		text: "This is a immediate message! ⏰",
		blocks: [
			{
				"type": "section",
				"text": {
					"type": "mrkdwn",
					"text": "What would you like to do with this message?"
				}
			},
			{
				"type": "actions",
				"elements": [
					{
						"type": "button",
						"text": {
							"type": "plain_text",
							"text": "👍 Like"
						},
						"style": "primary",
						"value": "like_action"
					},
					{
						"type": "button",
						"text": {
							"type": "plain_text",
							"text": "🙈 Hide"
						},
						"style": "danger",
						"value": "hide_action"
					},
					{
						"type": "button",
						"text": {
							"type": "plain_text",
							"text": "❌ Delete"
						},
						"value": "delete_action"
					},
					{
						"type": "button",
						"text": {
							"type": "plain_text",
							"text": "💬 Reply"
						},
						"value": "reply_action",
						"action_id": "reply_action"
					}
				]
			}
		]
	});

	console.log(result.ok);
})();

app.action(/.*/, async ({ body, ack, client }) => {

	await ack(); // always acknowledge

	const user = body.user.id;
	const action = body.actions[0].value;
	const channel = body.channel.id;
	const messageTs = body.message.ts;

	console.log(`User ${user} clicked ${action} on message ${messageTs}`);

	if (action === "like_action") {
		await client.chat.postMessage({
			channel,
			thread_ts: messageTs,
			text: `👍 <@${user}> liked this message`
		});
	} else if (action === "hide_action") {
		await client.chat.postMessage({
			channel,
			thread_ts: messageTs,
			text: `🙈 <@${user}> wants to hide this message`
		});
	} else if (action === "delete_action") {
		try {
			await client.chat.delete({
				channel,
				ts: messageTs
			});
		} catch (err) {
			console.error("Failed to delete message:", err);
		}
	} else if (action === "reply_action") {
		await client.views.open({
			trigger_id: body.trigger_id,
			view: {
				type: 'modal',
				callback_id: 'reply_modal',
				title: {
					type: 'plain_text',
					text: 'Reply'
				},
				submit: {
					type: 'plain_text',
					text: 'Send'
				},
				close: {
					type: 'plain_text',
					text: 'Cancel'
				},
				private_metadata: JSON.stringify({
					channel: body.channel.id,
					message_ts: body.message.ts
				}),
				blocks: [
					{
						type: 'input',
						block_id: 'reply_block',
						element: {
							type: 'plain_text_input',
							action_id: 'reply_input',
							multiline: true,
							placeholder: {
								type: 'plain_text',
								text: 'Type your reply here...'
							}
						},
						label: {
							type: 'plain_text',
							text: 'Your reply'
						}
					}
				]
			}
		});
	}
});

app.view('reply_modal', async ({ ack, body, view, client }) => {
  await ack();

  const user = body.user.id;
  const reply = view.state.values.reply_block.reply_input.value;

  const metadata = JSON.parse(view.private_metadata);
  const channel = metadata.channel;
  const messageTs = metadata.message_ts;

  // Post reply in thread
  await client.chat.postMessage({
    channel,
    thread_ts: messageTs,
    text: `💬 <@${user}> replied:\n>${reply}`
  });

  console.log(`Reply received from user ${user}: ${reply}`);
});