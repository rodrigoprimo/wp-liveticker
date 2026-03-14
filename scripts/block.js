/**
 * stklcode-liveticker Gutenberg Block
 *
 * Gutenberg Block to integrate the liveticker widget without shortcode.
 */
{
	const __ = wp.i18n.__;
	const registerBlockType = wp.blocks.registerBlockType;
	const registerStore = wp.data.registerStore;
	const withSelect = wp.data.withSelect;
	const el = wp.element.createElement;

	/**
	 * Datastore actions.
	 */
	const actions = {
		setTickers: (tickers) => ({ type: 'SET_TICKERS', tickers }),
	};

	registerStore('scliveticker/ticker', {
		reducer: (state = { tickers: null }, action) => {
			switch (action.type) {
				case 'SET_TICKERS':
					return {
						...state,
						tickers: action.tickers,
					};
				default:
					return state;
			}
		},

		actions,

		selectors: {
			receiveTickers: (state) => state.tickers,
		},

		resolvers: {
			receiveTickers: () =>
				wp
					.apiFetch({ path: '/wp/v2/scliveticker_ticker' })
					.then((tickers) =>
						actions.setTickers(
							tickers.map((t) => ({
								name: t.name,
								slug: t.slug,
							}))
						)
					),
		},
	});

	registerBlockType('scliveticker/ticker', {
		title: __('Liveticker', 'stklcode-liveticker'),
		icon: 'rss',
		category: 'widgets',
		keywords: [__('Liveticker', 'stklcode-liveticker')],
		attributes: {
			ticker: {
				type: 'string',
				default: '',
			},
			limit: {
				type: 'number',
				default: 5,
			},
			unlimited: {
				type: 'boolean',
				default: false,
			},
			sort: {
				type: 'string',
				// implicit default: 'desc', left empty here for backwards compatibility of the block
			},
		},
		edit: withSelect((select) => ({
			tickers: select('scliveticker/ticker').receiveTickers(),
		}))((props) => {
			const { attributes, className, setAttributes, tickers } = props;

			const label = [
				el(wp.components.Dashicon, { icon: 'rss' }),
				__('Liveticker', 'stklcode-liveticker'),
			];
			let content;
			if (null === tickers) {
				// Tickers not yet loaded.
				content = [
					el(
						'span',
						{ className: 'components-base-control label' },
						label
					),
					el(wp.components.Spinner),
				];
			} else if (0 === tickers.length) {
				// No tickers available.
				content = [
					el(
						'span',
						{ className: 'components-base-control label' },
						label
					),
					el(
						'span',
						null,
						__('No tickers available', 'stklcode-liveticker')
					),
				];
			} else {
				// Tickers loaded and available.
				if (!attributes.ticker && tickers.length > 0) {
					setAttributes({ ticker: tickers[0].slug });
				}
				content = [
					el(wp.components.SelectControl, {
						label,
						value: attributes.ticker,
						options: tickers.map((t) => ({
							value: t.slug,
							label: t.name,
						})),
						onChange: (val) => {
							setAttributes({ ticker: val });
						},
					}),
					el(wp.components.TextControl, {
						label: __('Number of Ticks', 'stklcode-liveticker'),
						type: 'number',
						min: 1,
						step: 1,
						disabled: attributes.unlimited,
						value: attributes.limit,
						onChange: (val) => {
							setAttributes({ limit: Number(val) });
						},
					}),
					el(wp.components.CheckboxControl, {
						label: __('unlimited', 'stklcode-liveticker'),
						checked: attributes.unlimited,
						onChange: (val) => {
							setAttributes({ unlimited: val });
						},
					}),
					el(wp.components.SelectControl, {
						label: __('Output direction', 'stklcode-liveticker'),
						value: attributes.sort,
						options: [
							{
								value: 'desc',
								label: __(
									'newest first',
									'stklcode-liveticker'
								),
							},
							{
								value: 'asc',
								label: __(
									'oldest first',
									'stklcode-liveticker'
								),
							},
						],
						onChange: (val) => {
							setAttributes({ sort: val });
						},
					}),
				];
			}

			return el(
				'div',
				{ className: className + ' components-placeholder' },
				content
			);
		}),
		save: (props) =>
			el('div', {
				className: 'sclt-ajax',
				'data-sclt-ticker': props.attributes.ticker,
				'data-sclt-limit': props.attributes.unlimited
					? 0
					: props.attributes.limit,
				'data-sclt-last': 0,
				'data-sclt-sort': props.attributes.sort,
			}),
	});
}
