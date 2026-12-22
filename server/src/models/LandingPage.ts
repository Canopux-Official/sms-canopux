// import mongoose from 'mongoose';

// const statSchema = new mongoose.Schema({
//     target: { type: Number, required: true },

//     suffix: { type: String, default: '' },

//     divisor: { type: Number, default: 1 },

//     label: { type: String, required: true }
// }, { _id: false });


// const courseSchema = new mongoose.Schema({
//     courseId: { type: String, required: true },

//     title: { type: String, required: true },

//     description: { type: String, required: true },

//     level: { type: String, required: true },

//     students: { type: Number, default: 0 },

//     duration: { type: String, required: true },

//     features: [{ type: String }],

//     gradient: { type: String }
// });


// const facultySchema = new mongoose.Schema({
//     name: { type: String, required: true },

//     title: { type: String, required: true },

//     subject: { type: String, required: true },

//     experience: { type: String, required: true },

//     qualification: { type: String, required: true },

//     specialty: { type: String, required: true },

//     initials: { type: String },

//     image: { type: String, required: true },

//     bio: { type: String, required: true }
// });

// const scoreEntrySchema = new mongoose.Schema({
//     exam: { type: String, required: true },

//     score: { type: String, required: true }
// }, { _id: false });


// const resultSchema = new mongoose.Schema({
//     name: { type: String, required: true },

//     scores: [scoreEntrySchema],

//     course: { type: String, required: true },
//     image: { type: String, required: true },
//     bio: { type: String, required: true },

//     currentStatus: [{ type: String }],

//     youtubeLink: { type: String }
// });


// const faqSchema = new mongoose.Schema({
//     q: { type: String, required: true },

//     a: { type: String, required: true }
// });

// const galleryImageSchema = new mongoose.Schema({
//     url: { type: String, required: true },

//     publicId: { type: String }
// }, { _id: false });


// const landingPageSchema = new mongoose.Schema({

//     organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, unique: true },

//     seo: {
//         title: { type: String, trim: true, maxlength: 70 },
//         description: { type: String, trim: true, maxlength: 160 }
//     },

//     hero: {
//         heading: { type: String, default: '' },

//         subheading: { type: String, default: '' },

//         image: { type: String },

//         stats: [statSchema]
//     },

//     courses: [courseSchema],

//     faculty: [facultySchema],

//     facultyStats: [{
//         value: { type: String, required: true },
//         label: { type: String, required: true }
//     }],

//     results: [resultSchema],

//     faqs: [faqSchema],

//     gallery: [galleryImageSchema],

//     footer: {
//         phones: [{ type: String }],

//         email: { type: String },

//         address: { type: String },

//         copyrightText: { type: String, default: '' },

//         socialLinks: {
//             facebook: { type: String, default: '#' },
//             instagram: { type: String, default: '#' },
//             linkedin: { type: String, default: '#' },
//             twitter: { type: String, default: '#' }
//         }
//     }
// }, {
//     timestamps: true
// });

// export default mongoose.model('LandingPage', landingPageSchema);




import mongoose from 'mongoose';

const statSchema = new mongoose.Schema({
    target: { type: Number, required: true },
    suffix: { type: String, default: '' },
    divisor: { type: Number, default: 1 },
    label: { type: String, required: true }
}, { _id: false });

const courseSchema = new mongoose.Schema({
    courseId: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    level: { type: String, required: true },
    students: { type: Number, default: 0 },
    duration: { type: String, required: true },
    features: [{ type: String }],
    gradient: { type: String }
});

const facultySchema = new mongoose.Schema({
    name: { type: String, required: true },
    title: { type: String, required: true },
    subject: { type: String, required: true },
    experience: { type: String, required: true },
    qualification: { type: String, required: true },
    specialty: { type: String, required: true },
    initials: { type: String },
    image: { type: String, required: true },
    imagePublicId: { type: String },
    bio: { type: String, required: true }
});

const scoreEntrySchema = new mongoose.Schema({
    exam: { type: String, required: true },
    score: { type: String, required: true }
}, { _id: false });

const resultSchema = new mongoose.Schema({
    name: { type: String, required: true },
    scores: [scoreEntrySchema],
    course: { type: String, required: true },
    image: { type: String, required: true },
    imagePublicId: { type: String },
    bio: { type: String, required: true },
    currentStatus: [{ type: String }],
    youtubeLink: { type: String }
});

const faqSchema = new mongoose.Schema({
    q: { type: String, required: true },
    a: { type: String, required: true }
});

const galleryImageSchema = new mongoose.Schema({
    url: { type: String, required: true },
    publicId: { type: String }
}, { _id: false });

const landingPageSchema = new mongoose.Schema({
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, unique: true },
    seo: {
        title: { type: String, trim: true, maxlength: 70 },
        description: { type: String, trim: true, maxlength: 160 }
    },
    hero: {
        heading: { type: String, default: '' },
        subheading: { type: String, default: '' },
        image: { type: String },
        imagePublicId: { type: String },
        stats: [statSchema]
    },
    courses: [courseSchema],
    faculty: [facultySchema],
    facultyStats: [{
        value: { type: String, required: true },
        label: { type: String, required: true }
    }],
    results: [resultSchema],
    faqs: [faqSchema],
    gallery: [galleryImageSchema],
    footer: {
        phones: [{ type: String }],
        email: { type: String },
        address: { type: String },
        copyrightText: { type: String, default: '' },
        socialLinks: {
            facebook: { type: String, default: '#' },
            instagram: { type: String, default: '#' },
            linkedin: { type: String, default: '#' },
            twitter: { type: String, default: '#' }
        }
    }
}, {
    timestamps: true
});

export default mongoose.model('LandingPage', landingPageSchema);