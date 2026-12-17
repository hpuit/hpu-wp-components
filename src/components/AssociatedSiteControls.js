/**
 * Component for rendering associated site controls.
 *
 * @param {Object} props - The component props.
 * @param {string} [props.label] - The label for the control.
 * @param {string} [props.className] - Additional class names for the control.
 * @param {boolean} [props.isMultiSelect] - Whether the control allows multiple selections.
 * @param {Array} [props.siteArray] - Array of site IDs to be pre-selected.
 * @param {number} [props.siteID] - Single site ID to be pre-selected.
 * @param {Function} [props.onChange] - Callback function to handle changes.
 * @param {string} [props.placeholder] - Multi-select search placeholder (default "Search sites").
 * @param {boolean} [props.hideLabelFromVision] - Multi-select: hide the heading visually, as in a panel whose title names it.
 */
import {
	BaseControl,
	SearchControl,
	CheckboxControl,
	ComboboxControl,
	Spinner,
	__experimentalVStack as VStack,
} from "@wordpress/components";
import { useEffect, useState } from "@wordpress/element";

export function AssociatedSiteControls( props ) {

	// States
	const [ isLoading,     setIsLoading     ] = useState( true );
	const [ searchInput,   setSearchInput   ] = useState( '' );
	const [ queriedSites,  setQueriedSites  ] = useState( [] );
	const [ siteArray,     setSiteArray     ] = useState( () => {
		if ( props?.siteArray && Array.isArray( props?.siteArray ) ) {
			return props.siteArray;
		}
		else if ( props?.siteID ) {
			return [ props.siteID ];
		}
		return [];
	} );

	// Consts
	const isMultiSelect = props?.isMultiSelect ?? ( props?.siteArray !== undefined );
	const className     = ( props?.className ? props.className + ' ' : '' ) + 'hpu-associated-site-control';
	const onChange	    = props?.onChange || ( () => {} );

	const handleChange = ( value, id ) => {
		let updatedArray;

		if ( value ) {
			updatedArray = addValue( id );
		}
		else {
			updatedArray = removeValue( id );
		}

		const changeValue = isMultiSelect ? updatedArray : updatedArray[0];
		onChange( changeValue );
		setSiteArray( updatedArray );
	}

	const addValue = ( id ) => {
		if ( isMultiSelect && siteArray.includes( id ) ) {
			return;
		}
		const updatedArray = isMultiSelect ? [ ...siteArray, id ] : [ id ];
		return updatedArray;
	}

	const removeValue = ( id ) => {
		const updatedArray = isMultiSelect ? siteArray.filter( ( value ) => value !== id ) : [];
		return updatedArray;
	}

	const handleSearchInputChange = ( value ) => {
		setSearchInput( value );
	}

	useEffect( () => {
		setIsLoading( true );
		const fetchBlogs = async () => {
			try {
				if ( window?.HPUCustomBlockData?.blogs ) {
					return window.HPUCustomBlockData.blogs;
				}
				else {
					const response = await fetch( `${ window.location.origin }/wp-json/hpu/v1/blogs?per_page=0` );
					if ( response.ok ) {
						const data = await response.json();
						return data;
					} else {
						console.warn( 'Failed to fetch blogs:', response.statusText );
						return [];
					}
				}
			}
			catch ( error ) {
				console.warn( 'Failed to fetch blogs:', error );
				return [];
			}
		}

		const filterBlogs = async () => {
			const blogs = await fetchBlogs();
			const selectedSites = blogs.filter( ( blog ) => {
				return siteArray.includes( blog.id );
			} );
			// const selectedSites = [];
			const filteredSites = blogs.filter( ( blog ) => {
				const blogLabel = `${ blog.name } - ${ blog.path }`;
				return ( blogLabel.toLowerCase().includes( searchInput.toLowerCase() ) && ! siteArray.includes( blog.id ) );
			} ).slice( 0, 5 );
			setQueriedSites( [ ...selectedSites, ...filteredSites ] );
		}
		filterBlogs();
		setIsLoading( false );
	}, [ searchInput ] );

	// Multi-select draws as core's Categories panel does (HierarchicalTermSelector):
	// a stack with core's 16 px gap, the search field labelled for screen readers
	// with a placeholder, and the choices in core's hierarchical-terms list, so
	// they take core's own spacing and scroll box (T-625). hideLabelFromVision
	// hides the heading where a panel title already names the control.
	if ( isMultiSelect ) {
		const label       = props.label || 'Associated Sites';
		const placeholder = props.placeholder || 'Search sites';
		return (
			<BaseControl
				label={ label }
				hideLabelFromVision={ !! props.hideLabelFromVision }
				className={ className }
				__nextHasNoMarginBottom
			>
				<VStack spacing={ 4 }>
					<SearchControl
						className='hpu-associated-site-control--search-input'
						label={ placeholder }
						placeholder={ placeholder }
						value={ searchInput }
						onChange={ handleSearchInputChange }
						__nextHasNoMarginBottom
					/>
					<div
						className='editor-post-taxonomies__hierarchical-terms-list'
						role='group'
						aria-label={ label }
					>
						{ queriedSites && queriedSites.map( ( blog ) => (
							<div key={ blog.id } className='editor-post-taxonomies__hierarchical-terms-choice'>
								<CheckboxControl
									label={ `${ blog.name } - ${ blog.path }` }
									onChange={ ( value ) => { handleChange( value, blog.id ) } }
									checked={ siteArray.includes( blog.id ) }
									__nextHasNoMarginBottom
								/>
							</div>
						) ) }
						{ isLoading && ( <Spinner/> ) }
					</div>
				</VStack>
			</BaseControl>
		);
	}

	return (
		<BaseControl
			label={ props.label || 'Associated Site' }
			className={ className }
			__nextHasNoMarginBottom
		>
			<ComboboxControl
				className='hpu-associated-site-control--combobox'
				value={ siteArray[0] }
				onChange={ ( value ) => { handleChange( value, value ) } }
				onFilterValueChange={ handleSearchInputChange }
				options={ queriedSites.map( ( blog ) => ( { value: blog.id, label: `${ blog.name } - ${ blog.path }` } ) ) }
				__nextHasNoMarginBottom
			/>
		</BaseControl>
	)
}
